<?php

use App\Http\Controllers\Api\AdminAccountController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BillingController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CourseController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\EnrollmentController;
use App\Http\Controllers\Api\LessonController;
use App\Http\Controllers\Api\LevelController;
use App\Http\Controllers\Api\PlacementController;
use App\Http\Controllers\Api\QuestionController;
use App\Http\Controllers\Api\QuizController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\TutorController;
use Illuminate\Support\Facades\Route;

// Laravel adds the /api prefix. Sanctum adds sessions and CSRF for the React SPA.
Route::group([], function () {
    Route::post('register/student', [AuthController::class, 'registerStudent'])->middleware('throttle:5,1');
    Route::post('register/instructor', [AuthController::class, 'registerInstructor'])->middleware('throttle:5,1');
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:10,1');

    Route::get('categories', [CategoryController::class, 'index']);
    Route::get('categories/{category}', [CategoryController::class, 'show']);
    Route::get('levels', [LevelController::class, 'index']);
    Route::get('levels/{level}', [LevelController::class, 'show']);
    Route::get('plans', [BillingController::class, 'plans']);
    Route::get('plans/{plan}', [BillingController::class, 'showPlan']);
    Route::get('courses', [CourseController::class, 'index']);
    Route::get('courses/{course}', [CourseController::class, 'show']);
    Route::get('courses/{course}/lessons', [LessonController::class, 'index']);
    Route::get('courses/{course}/lessons/{lesson}', [LessonController::class, 'show']);
    Route::get('courses/{course}/reviews', [ReviewController::class, 'index']);
    Route::get('courses/{course}/reviews/{review}', [ReviewController::class, 'show']);
    Route::post('student/logout', [AuthController::class, 'logout'])->middleware(['auth:sanctum', 'role:student']);
    Route::post('instructor/logout', [AuthController::class, 'logout'])->middleware(['auth:sanctum', 'role:instructor']);

    Route::middleware(['auth:sanctum', 'role:student', 'account.active'])->prefix('student')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::patch('me', [AuthController::class, 'updateProfile']);
        Route::get('dashboard', [DashboardController::class, 'student']);
        Route::get('placement', [PlacementController::class, 'show']);
        Route::post('placement/submit', [PlacementController::class, 'submit']);
        Route::get('placement/result', [PlacementController::class, 'result']);
        Route::get('enrollments', [EnrollmentController::class, 'index']);
        Route::get('subscriptions', [BillingController::class, 'subscriptions']);
        Route::get('payments', [BillingController::class, 'payments']);
        Route::get('enrollments/{enrollment}', [EnrollmentController::class, 'show']);
        Route::post('courses/{course}/enroll', [EnrollmentController::class, 'store']);
        Route::post('enrollments/{enrollment}/lessons/{lesson}/complete', [EnrollmentController::class, 'completeLesson']);
        Route::post('courses/{course}/reviews', [ReviewController::class, 'store']);
        Route::patch('reviews/{review}', [ReviewController::class, 'update']);
        Route::delete('reviews/{review}', [ReviewController::class, 'destroy']);
        Route::post('tutor/converse', [TutorController::class, 'converse'])->middleware('throttle:20,1');
    });

    Route::middleware(['auth:sanctum', 'role:instructor', 'account.active'])->prefix('instructor')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::patch('me', [AuthController::class, 'updateProfile']);
        Route::middleware('instructor.approved')->group(function () {
            Route::get('dashboard', [DashboardController::class, 'instructor']);
            Route::get('courses', [CourseController::class, 'index']);
            Route::post('courses', [CourseController::class, 'store']);
            Route::get('courses/{course}', [CourseController::class, 'show']);
            Route::patch('courses/{course}', [CourseController::class, 'update']);
            Route::patch('courses/{course}/status', [CourseController::class, 'publish']);
            Route::delete('courses/{course}', [CourseController::class, 'destroy']);
            Route::post('courses/{course}/lessons', [LessonController::class, 'store']);
            Route::patch('courses/{course}/lessons/{lesson}', [LessonController::class, 'update']);
            Route::delete('courses/{course}/lessons/{lesson}', [LessonController::class, 'destroy']);
            Route::get('courses/{course}/quizzes', [QuizController::class, 'index']);
            Route::post('courses/{course}/quizzes', [QuizController::class, 'store']);
            Route::get('courses/{course}/quizzes/{quiz}', [QuizController::class, 'show']);
            Route::patch('courses/{course}/quizzes/{quiz}', [QuizController::class, 'update']);
            Route::delete('courses/{course}/quizzes/{quiz}', [QuizController::class, 'destroy']);
            Route::post('courses/{course}/quizzes/{quiz}/questions', [QuestionController::class, 'store']);
            Route::patch('courses/{course}/quizzes/{quiz}/questions/{question}', [QuestionController::class, 'update']);
            Route::delete('courses/{course}/quizzes/{quiz}/questions/{question}', [QuestionController::class, 'destroy']);
            Route::get('courses/{course}/quizzes/{quiz}/attempts', [QuizController::class, 'attempts']);
        });
    });

    Route::middleware(['auth:sanctum', 'role:student', 'account.active'])->prefix('student')->group(function () {
        Route::get('courses/{course}/quizzes', [QuizController::class, 'index']);
        Route::get('courses/{course}/quizzes/{quiz}', [QuizController::class, 'show']);
        Route::post('courses/{course}/quizzes/{quiz}/submit', [QuizController::class, 'submit']);
        Route::get('courses/{course}/quizzes/{quiz}/attempts', [QuizController::class, 'attempts']);
    });

    Route::middleware(['auth:sanctum', 'role:admin'])->prefix('admin')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::patch('me', [AuthController::class, 'updateProfile']);
        Route::post('logout', [AuthController::class, 'logout']);
        Route::get('dashboard', [DashboardController::class, 'admin']);
        Route::get('plans', [BillingController::class, 'plans']);
        Route::post('plans', [BillingController::class, 'storePlan']);
        Route::patch('plans/{plan}', [BillingController::class, 'updatePlan']);
        Route::delete('plans/{plan}', [BillingController::class, 'deletePlan']);
        Route::get('payments', [BillingController::class, 'payments']);
        Route::get('students', [AdminAccountController::class, 'students']);
        Route::get('students/{student}', [AdminAccountController::class, 'student']);
        Route::patch('students/{student}', [AdminAccountController::class, 'updateStudent']);
        Route::get('instructors', [AdminAccountController::class, 'instructors']);
        Route::get('instructors/{instructor}', [AdminAccountController::class, 'instructor']);
        Route::patch('instructors/{instructor}', [AdminAccountController::class, 'updateInstructor']);
        Route::post('instructors/{instructor}/review', [AdminAccountController::class, 'reviewInstructor']);
        Route::post('categories', [CategoryController::class, 'store']);
        Route::patch('categories/{category}', [CategoryController::class, 'update']);
        Route::delete('categories/{category}', [CategoryController::class, 'destroy']);
        Route::post('levels', [LevelController::class, 'store']);
        Route::patch('levels/{level}', [LevelController::class, 'update']);
        Route::delete('levels/{level}', [LevelController::class, 'destroy']);
    });
});
