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
use App\Http\Controllers\Api\Instructor\CourseController as InstructorCourseController;
use App\Http\Controllers\Api\Instructor\DashboardController as InstructorDashboardController;
use App\Http\Controllers\Api\Instructor\LessonController as InstructorLessonController;
use App\Http\Controllers\Api\Instructor\QuestionController;
use App\Http\Controllers\Api\Instructor\QuizController as InstructorQuizController;
use App\Http\Controllers\Api\Public\CategoryController as PublicCategoryController;
use App\Http\Controllers\Api\Public\CourseController as PublicCourseController;
use App\Http\Controllers\Api\Public\LessonController as PublicLessonController;
use App\Http\Controllers\Api\Public\LevelController as PublicLevelController;
use App\Http\Controllers\Api\Public\PlanController as PublicPlanController;
use App\Http\Controllers\Api\Public\ReviewController as PublicReviewController;
use App\Http\Controllers\Api\Student\BillingController as StudentBillingController;
use App\Http\Controllers\Api\Student\DashboardController as StudentDashboardController;
use App\Http\Controllers\Api\Student\EnrollmentController;
use App\Http\Controllers\Api\Student\PlacementController;
use App\Http\Controllers\Api\Student\QuizController as StudentQuizController;
use App\Http\Controllers\Api\Student\ReviewController as StudentReviewController;
use App\Http\Controllers\Api\Student\TutorController;
use Illuminate\Support\Facades\Route;

// Laravel adds the /api prefix. Sanctum adds sessions and CSRF for the React SPA.
Route::group([], function () {
    Route::post('register/student', [AuthController::class, 'registerStudent'])->middleware('throttle:5,1');
    Route::post('register/instructor', [AuthController::class, 'registerInstructor'])->middleware('throttle:5,1');
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:10,1');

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
    Route::post('student/logout', [AuthController::class, 'logout'])->middleware(['auth:sanctum', 'role:student']);
    Route::post('instructor/logout', [AuthController::class, 'logout'])->middleware(['auth:sanctum', 'role:instructor']);

    Route::middleware(['auth:sanctum', 'role:student', 'account.active'])->prefix('student')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::patch('me', [AuthController::class, 'updateProfile']);
        Route::get('dashboard', [StudentDashboardController::class, 'student']);
        Route::get('placement', [PlacementController::class, 'show']);
        Route::post('placement/submit', [PlacementController::class, 'submit']);
        Route::get('placement/result', [PlacementController::class, 'result']);
        Route::get('enrollments', [EnrollmentController::class, 'index']);
        Route::get('subscriptions', [StudentBillingController::class, 'subscriptions']);
        Route::get('payments', [StudentBillingController::class, 'payments']);
        Route::get('enrollments/{enrollment}', [EnrollmentController::class, 'show']);
        Route::post('courses/{course}/enroll', [EnrollmentController::class, 'store']);
        Route::post('enrollments/{enrollment}/lessons/{lesson}/complete', [EnrollmentController::class, 'completeLesson']);
        Route::post('courses/{course}/reviews', [StudentReviewController::class, 'store']);
        Route::patch('reviews/{review}', [StudentReviewController::class, 'update']);
        Route::delete('reviews/{review}', [StudentReviewController::class, 'destroy']);
        Route::post('tutor/converse', [TutorController::class, 'converse'])->middleware('throttle:20,1');
    });

    Route::middleware(['auth:sanctum', 'role:instructor', 'account.active'])->prefix('instructor')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::patch('me', [AuthController::class, 'updateProfile']);
        Route::middleware('instructor.approved')->group(function () {
            Route::get('dashboard', [InstructorDashboardController::class, 'instructor']);
            Route::get('courses', [PublicCourseController::class, 'index']);
            Route::post('courses', [InstructorCourseController::class, 'store']);
            Route::get('courses/{course}', [PublicCourseController::class, 'show']);
            Route::patch('courses/{course}', [InstructorCourseController::class, 'update']);
            Route::patch('courses/{course}/status', [InstructorCourseController::class, 'publish']);
            Route::delete('courses/{course}', [InstructorCourseController::class, 'destroy']);
            Route::post('courses/{course}/lessons', [InstructorLessonController::class, 'store']);
            Route::patch('courses/{course}/lessons/{lesson}', [InstructorLessonController::class, 'update']);
            Route::delete('courses/{course}/lessons/{lesson}', [InstructorLessonController::class, 'destroy']);
            Route::get('courses/{course}/quizzes', [InstructorQuizController::class, 'index']);
            Route::post('courses/{course}/quizzes', [InstructorQuizController::class, 'store']);
            Route::get('courses/{course}/quizzes/{quiz}', [InstructorQuizController::class, 'show']);
            Route::patch('courses/{course}/quizzes/{quiz}', [InstructorQuizController::class, 'update']);
            Route::delete('courses/{course}/quizzes/{quiz}', [InstructorQuizController::class, 'destroy']);
            Route::post('courses/{course}/quizzes/{quiz}/questions', [QuestionController::class, 'store']);
            Route::patch('courses/{course}/quizzes/{quiz}/questions/{question}', [QuestionController::class, 'update']);
            Route::delete('courses/{course}/quizzes/{quiz}/questions/{question}', [QuestionController::class, 'destroy']);
            Route::get('courses/{course}/quizzes/{quiz}/attempts', [InstructorQuizController::class, 'attempts']);
        });
    });

    Route::middleware(['auth:sanctum', 'role:student', 'account.active'])->prefix('student')->group(function () {
        Route::get('courses/{course}/quizzes', [StudentQuizController::class, 'index']);
        Route::get('courses/{course}/quizzes/{quiz}', [StudentQuizController::class, 'show']);
        Route::post('courses/{course}/quizzes/{quiz}/submit', [StudentQuizController::class, 'submit']);
        Route::get('courses/{course}/quizzes/{quiz}/attempts', [StudentQuizController::class, 'attempts']);
    });

    Route::middleware(['auth:sanctum', 'role:admin'])->prefix('admin')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::patch('me', [AuthController::class, 'updateProfile']);
        Route::post('logout', [AuthController::class, 'logout']);
        Route::get('dashboard', [AdminDashboardController::class, 'admin']);
        Route::get('plans', [AdminPlanController::class, 'plans']);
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
        Route::patch('instructor-applications/{instructor}/approve', [InstructorApplicationController::class, 'approve']);
        Route::patch('instructor-applications/{instructor}/reject', [InstructorApplicationController::class, 'reject']);
        Route::get('courses', [AdminCourseController::class, 'index']);
        Route::get('courses/{course}', [AdminCourseController::class, 'show']);
        Route::patch('courses/{course}/status', [AdminCourseController::class, 'updateStatus']);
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
