<?php

use App\Http\Controllers\Api\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Api\Admin\CourseController as AdminCourseController;
use App\Http\Controllers\Api\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Api\Admin\EnrollmentController as AdminEnrollmentController;
use App\Http\Controllers\Api\Admin\InstructorApplicationController;
use App\Http\Controllers\Api\Admin\InstructorController as AdminInstructorController;
use App\Http\Controllers\Api\Admin\LevelController as AdminLevelController;
use App\Http\Controllers\Api\Admin\PaymentController as AdminPaymentController;
use App\Http\Controllers\Api\Admin\PlanController as AdminPlanController;
use App\Http\Controllers\Api\Admin\ReportController;
use App\Http\Controllers\Api\Admin\StudentController as AdminStudentController;
use App\Http\Controllers\Api\Admin\UserController as AdminUserController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\Student\GoogleAuthController as StudentGoogleAuthController;
use App\Http\Controllers\Api\Instructor as InstructorApi;
use App\Http\Controllers\Api\Public\CategoryController as PublicCategoryController;
use App\Http\Controllers\Api\Public\CourseController as PublicCourseController;
use App\Http\Controllers\Api\Public\InstructorController as PublicInstructorController;
use App\Http\Controllers\Api\Public\LessonController as PublicLessonController;
use App\Http\Controllers\Api\Public\LevelController as PublicLevelController;
use App\Http\Controllers\Api\Public\PlanController as PublicPlanController;
use App\Http\Controllers\Api\Public\ReviewController as PublicReviewController;
use App\Http\Controllers\Api\StripeWebhookController;
use App\Http\Controllers\Api\Student\BillingController as StudentBillingController;
use App\Http\Controllers\Api\Student\CheckoutController;
use App\Http\Controllers\Api\Student\DashboardController as StudentDashboardController;
use App\Http\Controllers\Api\Student\EnrollmentController;
use App\Http\Controllers\Api\Student\LevelExamController;
use App\Http\Controllers\Api\Student\PlacementController;
use App\Http\Controllers\Api\Student\QuizController as StudentQuizController;
use App\Http\Controllers\Api\Student\ReviewController as StudentReviewController;
use App\Http\Controllers\Api\Student\TutorController;
use App\Http\Middleware\EnsureCourseOwnership;
use Illuminate\Support\Facades\Route;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;

Route::post('webhooks/stripe', StripeWebhookController::class)
    ->withoutMiddleware(EnsureFrontendRequestsAreStateful::class);

// Laravel adds the /api prefix. Sanctum adds sessions and CSRF for the React SPA.
Route::group([], function () {
    Route::post('register/student', [AuthController::class, 'registerStudent'])->middleware('throttle:5,1,student-registration');
    // OAuth browser redirects get their session from the web middleware.
    Route::prefix('student/google')
        ->middleware(['web', 'throttle:10,1,student-google-oauth'])
        ->withoutMiddleware(EnsureFrontendRequestsAreStateful::class)
        ->group(function () {
            Route::get('redirect', [StudentGoogleAuthController::class, 'redirect']);
            Route::get('callback', [StudentGoogleAuthController::class, 'callback']);
        });
    /*
    |--------------------------------------------------------------------------
    | 01. Instructor Dashboard - Authentication
    |--------------------------------------------------------------------------
    */
    Route::post('register/instructor', [AuthController::class, 'registerInstructor'])->middleware('throttle:5,1,instructor-registration')->name('instructor.auth.registerInstructor');
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:10,1')->name('instructor.auth.login');
    Route::get('instructor/google/redirect', [AuthController::class, 'googleRedirect'])
        ->withoutMiddleware(EnsureFrontendRequestsAreStateful::class)
        ->middleware(['web', 'throttle:10,1,google-oauth'])->name('instructor.auth.googleRedirect');
    Route::get('instructor/google/callback', [AuthController::class, 'googleCallback'])
        ->withoutMiddleware(EnsureFrontendRequestsAreStateful::class)
        ->middleware(['web', 'throttle:10,1,google-oauth'])->name('instructor.auth.googleCallback');
    Route::post('instructor/logout', [AuthController::class, 'logout'])->middleware(['auth:sanctum', 'role:instructor'])->name('instructor.auth.logout');

    Route::get('categories', [PublicCategoryController::class, 'index']);
    Route::get('categories/{category}', [PublicCategoryController::class, 'show']);
    Route::get('levels', [PublicLevelController::class, 'index']);
    Route::get('levels/{level}', [PublicLevelController::class, 'show']);
    Route::get('plans', [PublicPlanController::class, 'plans']);
    Route::get('plans/{plan}', [PublicPlanController::class, 'showPlan']);
    Route::get('courses', [PublicCourseController::class, 'index']);
    Route::get('courses/{course}', [PublicCourseController::class, 'show']);
    Route::get('courses/{course}/lessons', [PublicLessonController::class, 'index']);
    Route::get('courses/{course}/lessons/{lesson}', [PublicLessonController::class, 'show']);
    Route::get('courses/{course}/reviews', [PublicReviewController::class, 'index']);
    Route::get('courses/{course}/reviews/{review}', [PublicReviewController::class, 'show']);
    Route::get('instructors', [PublicInstructorController::class, 'index']);
    Route::get('instructors/{instructor}', [PublicInstructorController::class, 'show'])->whereNumber('instructor');
    Route::post('student/logout', [AuthController::class, 'logout'])->middleware(['auth:sanctum', 'role:student']);

    Route::middleware(['auth:sanctum', 'role:student', 'account.active'])->prefix('student')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::patch('me', [AuthController::class, 'updateProfile']);
        Route::get('dashboard', [StudentDashboardController::class, 'student']);
        Route::get('placement', [PlacementController::class, 'show']);
        Route::post('placement/submit', [PlacementController::class, 'submit']);
        Route::get('placement/result', [PlacementController::class, 'result']);
        Route::get('level-exam', [LevelExamController::class, 'show']);
        Route::post('level-exam/submit', [LevelExamController::class, 'submit']);
        Route::get('enrollments', [EnrollmentController::class, 'index']);
        Route::prefix('checkout')->controller(CheckoutController::class)->group(function () {
            Route::get('/', 'pending');
            Route::post('/', 'start')->middleware('throttle:6,1,checkout-start');
            Route::get('{attempt}', 'show')->whereUuid('attempt');
            Route::post('{attempt}/sync', 'sync')->whereUuid('attempt')->middleware('throttle:30,1,checkout-sync');
            Route::post('{attempt}/cancel', 'cancel')->whereUuid('attempt')->middleware('throttle:6,1,checkout-cancel');
        });
        Route::get('subscriptions', [StudentBillingController::class, 'subscriptions']);
        Route::post('subscriptions', [StudentBillingController::class, 'requestPlan'])->middleware('throttle:6,1');
        Route::get('payments', [StudentBillingController::class, 'payments']);
        Route::get('enrollments/{enrollment}', [EnrollmentController::class, 'show']);
        Route::post('courses/{course}/enroll', [EnrollmentController::class, 'store']);
        Route::post('enrollments/{enrollment}/lessons/{lesson}/complete', [EnrollmentController::class, 'completeLesson']);
        Route::post('enrollments/{enrollment}/lessons/{lesson}/watch', [EnrollmentController::class, 'watch'])->middleware('throttle:20,1');
        Route::post('courses/{course}/reviews', [StudentReviewController::class, 'store']);
        Route::patch('reviews/{review}', [StudentReviewController::class, 'update']);
        Route::delete('reviews/{review}', [StudentReviewController::class, 'destroy']);
        Route::post('tutor/converse', [TutorController::class, 'converse'])->middleware('throttle:20,1');
        Route::post('tutor/speech', [TutorController::class, 'speech'])->middleware('throttle:20,1');
        Route::post('tutor/transcribe', [TutorController::class, 'transcribe'])->middleware('throttle:20,1');
    });

    Route::middleware(['auth:sanctum', 'role:instructor', 'account.active'])->prefix('instructor')->group(function () {
        /*
        |--------------------------------------------------------------------------
        | 02. Instructor Dashboard - Application
        |--------------------------------------------------------------------------
        */
        Route::get('application', [InstructorApi\ApplicationController::class, 'show'])->name('instructor.application.show');
        Route::post('application', [InstructorApi\ApplicationController::class, 'store'])->name('instructor.application.store');
        Route::patch('application', [InstructorApi\ApplicationController::class, 'update'])->name('instructor.application.update');
        Route::post('application/resubmit', [InstructorApi\ApplicationController::class, 'resubmit'])->name('instructor.application.resubmit');
        Route::get('application/documents/{document}/{index?}', [InstructorApi\ApplicationController::class, 'downloadDocument'])->whereNumber('index')->name('instructor.application.downloadDocument');

        /*
        |--------------------------------------------------------------------------
        | 03. Instructor Dashboard - Profile
        |--------------------------------------------------------------------------
        */
        Route::get('me', [InstructorApi\ProfileController::class, 'show'])->name('instructor.profile.show');
        Route::patch('me', [InstructorApi\ProfileController::class, 'update'])->name('instructor.profile.update');
        Route::middleware('instructor.approved')->group(function () {
            /*
            |--------------------------------------------------------------------------
            | 04. Instructor Dashboard - Overview
            |--------------------------------------------------------------------------
            */
            Route::get('dashboard', [InstructorApi\DashboardController::class, 'instructor'])->name('instructor.dashboard.instructor');


            /*
|--------------------------------------------------------------------------
| Instructor Dashboard - Categories Management
|--------------------------------------------------------------------------
*/

            // Get all categories
            Route::get('categories', [AdminCategoryController::class, 'index'])
                ->name('instructor.category.index');

            // Get category details
            Route::get('categories/{category}', [AdminCategoryController::class, 'show'])
                ->name('instructor.category.show');

            // Create category
            Route::post('categories', [AdminCategoryController::class, 'store'])
                ->name('instructor.category.store');

            // Update category or change status
            Route::patch('categories/{category}', [AdminCategoryController::class, 'update'])
                ->name('instructor.category.update');

            // Delete category
            Route::delete('categories/{category}', [AdminCategoryController::class, 'destroy'])
                ->name('instructor.category.destroy');

            /*
            |--------------------------------------------------------------------------
            | 05. Instructor Dashboard - Course Management
            |--------------------------------------------------------------------------
            */
            Route::get('drafts/{scope}', [InstructorApi\DraftController::class, 'show'])
                ->where('scope', '(course|lesson|question):[A-Za-z0-9:_-]{1,105}');
            Route::put('drafts/{scope}', [InstructorApi\DraftController::class, 'update'])
                ->where('scope', '(course|lesson|question):[A-Za-z0-9:_-]{1,105}');

            Route::get('courses', [InstructorApi\CourseController::class, 'index'])->name('instructor.course.index');
            Route::post('courses', [InstructorApi\CourseController::class, 'store'])->name('instructor.course.store');
            Route::post('courses/{course}/enrollments', [InstructorApi\StudentController::class, 'enroll'])->middleware(EnsureCourseOwnership::class);
            Route::delete('courses/{course}/enrollments/{enrollment}', [InstructorApi\StudentController::class, 'removeEnrollment'])->middleware(EnsureCourseOwnership::class)->whereNumber('enrollment');
            Route::get('courses/{course}', [InstructorApi\CourseController::class, 'show'])
                ->middleware(EnsureCourseOwnership::class)->name('instructor.course.show');
            Route::match(['put', 'patch'], 'courses/{course}', [InstructorApi\CourseController::class, 'update'])
                ->middleware(EnsureCourseOwnership::class)->name('instructor.course.update');
            // Instructor Dashboard - Course Publishing
            Route::patch('courses/{course}/publish', [InstructorApi\CourseController::class, 'publish'])
                ->middleware(EnsureCourseOwnership::class)->name('instructor.course.publish');
            Route::patch('courses/{course}/archive', [InstructorApi\CourseController::class, 'archive'])
                ->middleware(EnsureCourseOwnership::class)->name('instructor.course.archive');
            Route::delete('courses/{course}', [InstructorApi\CourseController::class, 'destroy'])
                ->middleware(EnsureCourseOwnership::class)->name('instructor.course.destroy');

            /*
            |--------------------------------------------------------------------------
            | 06. Instructor Dashboard - Lesson Management
            |--------------------------------------------------------------------------
            */
            Route::get('courses/{course}/lessons', [InstructorApi\LessonController::class, 'index'])
                ->middleware(EnsureCourseOwnership::class)->name('instructor.lesson.index');
            Route::post('courses/{course}/lessons', [InstructorApi\LessonController::class, 'store'])
                ->middleware(EnsureCourseOwnership::class)->name('instructor.lesson.store');
            Route::patch('courses/{course}/lessons/reorder', [InstructorApi\LessonController::class, 'reorder'])
                ->middleware(EnsureCourseOwnership::class)->name('instructor.lesson.reorder');
            Route::get('courses/{course}/lessons/{lesson}', [InstructorApi\LessonController::class, 'show'])
                ->middleware(EnsureCourseOwnership::class)->name('instructor.lesson.show');
            Route::patch('courses/{course}/lessons/{lesson}', [InstructorApi\LessonController::class, 'update'])
                ->middleware(EnsureCourseOwnership::class)->name('instructor.lesson.update');
            Route::delete('courses/{course}/lessons/{lesson}', [InstructorApi\LessonController::class, 'destroy'])
                ->middleware(EnsureCourseOwnership::class)->name('instructor.lesson.destroy');

            /*
            |--------------------------------------------------------------------------
            | 07. Instructor Dashboard - Quiz Management
            |--------------------------------------------------------------------------
            */
            Route::get('courses/{course}/quizzes', [InstructorApi\QuizController::class, 'index'])
                ->middleware(EnsureCourseOwnership::class)->name('instructor.quiz.index');
            Route::post('courses/{course}/quizzes', [InstructorApi\QuizController::class, 'store'])
                ->middleware(EnsureCourseOwnership::class)->name('instructor.quiz.store');
            Route::get('courses/{course}/quizzes/{quiz}', [InstructorApi\QuizController::class, 'show'])
                ->middleware(EnsureCourseOwnership::class)->name('instructor.quiz.show');
            Route::patch('courses/{course}/quizzes/{quiz}', [InstructorApi\QuizController::class, 'update'])
                ->middleware(EnsureCourseOwnership::class)->name('instructor.quiz.update');
            Route::delete('courses/{course}/quizzes/{quiz}', [InstructorApi\QuizController::class, 'destroy'])
                ->middleware(EnsureCourseOwnership::class)->name('instructor.quiz.destroy');
            Route::get('courses/{course}/quizzes/{quiz}/attempts', [InstructorApi\QuizController::class, 'attempts'])
                ->middleware(EnsureCourseOwnership::class)->name('instructor.quiz.attempts');
            Route::get('courses/{course}/quizzes/{quiz}/attempts/{attempt}', [InstructorApi\QuizController::class, 'attempt'])
                ->middleware(EnsureCourseOwnership::class)->name('instructor.quiz.attempt');
            Route::patch('courses/{course}/quizzes/{quiz}/attempts/{attempt}/grade', [InstructorApi\QuizController::class, 'adjustGrade'])
                ->middleware(EnsureCourseOwnership::class)->whereNumber('attempt');

            /*
            |--------------------------------------------------------------------------
            | 08. Instructor Dashboard - Question Management
            |--------------------------------------------------------------------------
            */
            Route::post('courses/{course}/quizzes/{quiz}/questions', [InstructorApi\QuestionController::class, 'store'])
                ->middleware(EnsureCourseOwnership::class)->name('instructor.question.store');
            Route::patch('courses/{course}/quizzes/{quiz}/questions/reorder', [InstructorApi\QuestionController::class, 'reorder'])
                ->middleware(EnsureCourseOwnership::class)->name('instructor.question.reorder');
            Route::patch('courses/{course}/quizzes/{quiz}/questions/{question}', [InstructorApi\QuestionController::class, 'update'])
                ->middleware(EnsureCourseOwnership::class)->name('instructor.question.update');
            Route::delete('courses/{course}/quizzes/{quiz}/questions/{question}', [InstructorApi\QuestionController::class, 'destroy'])
                ->middleware(EnsureCourseOwnership::class)->name('instructor.question.destroy');

            /*
            |--------------------------------------------------------------------------
            | 09. Instructor Dashboard - AI
            |--------------------------------------------------------------------------
            */
            Route::post('ai/preview', [InstructorApi\AIController::class, 'preview'])->middleware('throttle:8,1,instructor-ai')->name('instructor.ai.preview');
            Route::post('courses/{course}/quizzes/{quiz}/ai/confirm', [InstructorApi\AIController::class, 'confirm'])
                ->middleware(EnsureCourseOwnership::class)->name('instructor.ai.confirm');

            /*
            |--------------------------------------------------------------------------
            | 10. Instructor Dashboard - Student Management
            |--------------------------------------------------------------------------
            */
            Route::get('students', [InstructorApi\StudentController::class, 'index'])->name('instructor.student.index');
            Route::get('students/{student}', [InstructorApi\StudentController::class, 'show'])->whereNumber('student')->name('instructor.student.show');

            /*
            |--------------------------------------------------------------------------
            | 11. Instructor Dashboard - Reports and Analytics
            |--------------------------------------------------------------------------
            */
            Route::get('reports', [InstructorApi\ReportController::class, 'index'])->name('instructor.report.index');
            Route::get('reports/export', [InstructorApi\ReportController::class, 'export'])->name('instructor.report.export');

            /*
            |--------------------------------------------------------------------------
            | 12. Instructor Dashboard - Earnings
            |--------------------------------------------------------------------------
            */
            Route::get('earnings', [InstructorApi\EarningController::class, 'index'])->name('instructor.earning.index');

            /*
            |--------------------------------------------------------------------------
            | 13. Instructor Dashboard - Withdrawal
            |--------------------------------------------------------------------------
            */
            Route::get('withdrawals', [InstructorApi\WithdrawalController::class, 'index'])->name('instructor.withdrawal.index');
            Route::post('withdrawals', [InstructorApi\WithdrawalController::class, 'store'])->name('instructor.withdrawal.store');
            Route::get('withdrawals/{withdrawal}', [InstructorApi\WithdrawalController::class, 'show'])->whereNumber('withdrawal')->name('instructor.withdrawal.show');

            /*
            |--------------------------------------------------------------------------
            | 14. Instructor Dashboard - Review
            |--------------------------------------------------------------------------
            */
            Route::get('reviews', [InstructorApi\ReviewController::class, 'index'])->name('instructor.review.index');

            /*
            |--------------------------------------------------------------------------
            | 15. Instructor Dashboard - Notification
            |--------------------------------------------------------------------------
            */
            Route::get('notifications', [InstructorApi\NotificationController::class, 'index'])->name('instructor.notification.index');
            Route::get('notifications/unread-count', [InstructorApi\NotificationController::class, 'unread'])->name('instructor.notification.unread');
            Route::patch('notifications/read-all', [InstructorApi\NotificationController::class, 'readAll'])->name('instructor.notification.readAll');
            Route::patch('notifications/{notification}/read', [InstructorApi\NotificationController::class, 'read'])->name('instructor.notification.read');
        });
    });

    Route::middleware(['auth:sanctum', 'role:student', 'account.active'])->prefix('student')->group(function () {
        Route::get('courses/{course}/quizzes', [StudentQuizController::class, 'index']);
        Route::get('courses/{course}/quizzes/{quiz}', [StudentQuizController::class, 'show']);
        Route::post('courses/{course}/quizzes/{quiz}/start', [StudentQuizController::class, 'start']);
        Route::post('courses/{course}/quizzes/{quiz}/submit', [StudentQuizController::class, 'submit']);
        Route::get('courses/{course}/quizzes/{quiz}/attempts', [StudentQuizController::class, 'attempts']);
    });

    Route::middleware(['auth:sanctum', 'role:admin'])->prefix('admin')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::patch('me', [AuthController::class, 'updateProfile']);
        Route::post('logout', [AuthController::class, 'logout']);
        Route::get('dashboard', [AdminDashboardController::class, 'admin']);
        Route::get('plans', [AdminPlanController::class, 'plans']);
        Route::get('subscriptions', [StudentBillingController::class, 'records']);
        Route::get('subscription-requests', [StudentBillingController::class, 'pending']);
        Route::patch('subscription-requests/{subscription}', [StudentBillingController::class, 'review']);
        Route::post('plans', [AdminPlanController::class, 'storePlan']);
        Route::patch('plans/{plan}', [AdminPlanController::class, 'updatePlan']);
        Route::delete('plans/{plan}', [AdminPlanController::class, 'deletePlan']);
        Route::get('payments', [AdminPaymentController::class, 'payments']);
        Route::get('users', [AdminUserController::class, 'index']);
        Route::get('students', [AdminStudentController::class, 'students']);
        Route::post('students', [AdminStudentController::class, 'store']);
        Route::get('students/{student}', [AdminStudentController::class, 'student']);
        Route::patch('students/{student}', [AdminStudentController::class, 'updateStudent']);
        Route::delete('students/{student}', [AdminStudentController::class, 'destroy']);
        Route::get('instructors', [AdminInstructorController::class, 'instructors']);
        Route::post('instructors', [AdminInstructorController::class, 'store']);
        Route::get('instructors/{instructor}', [AdminInstructorController::class, 'instructor']);
        Route::patch('instructors/{instructor}', [AdminInstructorController::class, 'updateInstructor']);
        Route::delete('instructors/{instructor}', [AdminInstructorController::class, 'destroy']);
        Route::post('instructors/{instructor}/review', [InstructorApplicationController::class, 'reviewInstructor']);
        Route::get('instructor-applications', [InstructorApplicationController::class, 'index']);
        Route::get('instructor-applications/{instructor}', [InstructorApplicationController::class, 'show']);
        Route::get('instructor-applications/{instructor}/documents/{document}/{index?}', [InstructorApplicationController::class, 'downloadDocument'])
            ->whereIn('document', ['cv', 'certificates'])->whereNumber('index');
        Route::patch('instructor-applications/{instructor}/approve', [InstructorApplicationController::class, 'approve']);
        Route::patch('instructor-applications/{instructor}/reject', [InstructorApplicationController::class, 'reject']);
        // Admin Dashboard - Courses Overview (read only)
        Route::get('courses', [AdminCourseController::class, 'index']);
        Route::get('courses/{course}', [AdminCourseController::class, 'show']);
        Route::get('categories', [PublicCategoryController::class, 'index']);
        Route::get('categories/{category}', [PublicCategoryController::class, 'show']);
        Route::post('categories', [AdminCategoryController::class, 'store']);
        Route::patch('categories/{category}', [AdminCategoryController::class, 'update']);
        Route::delete('categories/{category}', [AdminCategoryController::class, 'destroy']);
        Route::get('levels', [PublicLevelController::class, 'index']);
        Route::get('levels/{level}', [PublicLevelController::class, 'show']);
        Route::post('levels', [AdminLevelController::class, 'store']);
        Route::patch('levels/{level}', [AdminLevelController::class, 'update']);
        Route::delete('levels/{level}', [AdminLevelController::class, 'destroy']);
        Route::get('enrollments', [AdminEnrollmentController::class, 'index']);
        Route::get('enrollments/{enrollment}', [AdminEnrollmentController::class, 'show']);
        Route::patch('enrollments/{enrollment}/status', [AdminEnrollmentController::class, 'updateStatus']);
        Route::get('reports/users', [ReportController::class, 'users']);
        Route::get('reports/courses', [ReportController::class, 'courses']);
        Route::get('reports/enrollments', [ReportController::class, 'enrollments']);
        Route::get('reports/levels', [ReportController::class, 'levels']);
        Route::get('reports/{report}/export', [ReportController::class, 'export']);
    });
});
