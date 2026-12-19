<?php

namespace App\Http\Controllers\Api\Instructor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Instructor\ReportRequest;
use App\Services\Instructor\Analytics;
use App\Services\Instructor\Assessments;
use App\Http\Controllers\Api\Student\EnrollmentController;
use App\Http\Requests\Instructor\InstructorEnrollmentRequest;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

// Return academic activity only within courses taught by this instructor.
class StudentController extends Controller
{
    public function index(ReportRequest $request)
    {
        $analytics = new Analytics($request->user(), $request->validated());

        return [
            'success' => true,
            'data' => $analytics->students()->orderBy('name')->paginate($request->integer('per_page', 15)),
        ];
    }

    public function show(ReportRequest $request, int $student)
    {
        $analytics = new Analytics($request->user(), $request->validated());
        $user = $analytics->students()->findOrFail($student);
        $progress = $analytics->progress()->where('enrollments.user_id', $student)->select('progress.*')->get();
        $enrollments = $analytics->enrollments()
            ->where('user_id', $student)
            ->with(['course' => fn ($q) => $q
                ->select('id', 'title')
                ->withCount('lessons')])
            ->get();
        $completedByEnrollment = $progress->where('is_completed', true)->countBy('enrollment_id');
        foreach ($enrollments as $enrollment) {
            $completed = $completedByEnrollment->get($enrollment->id, 0);
            $enrollment->completion_percentage = Analytics::rate($completed, $enrollment->course->lessons_count);
        }

        return [
            'success' => true,
            'data' => [
                'student' => $user,
                'courses' => $enrollments,
                'progress' => $progress,
                'results' => $analytics->attempts()
                    ->where('user_id', $student)
                    ->get(['quiz_id', 'attempt_number', 'score', 'is_passed', 'submitted_at']),
            ],
        ];
    }

    public function enroll(InstructorEnrollmentRequest $request, Course $course)
    {
        return DB::transaction(function () use ($request, $course) {
            $locked = Course::lockForUpdate()->findOrFail($course->id);
            abort_unless($locked->status === 'published', 409);
            // A teacher can enroll only students already in their own roster.
            $student = User::whereIn('id', (new Analytics($request->user()))->enrollments()->select('user_id'))
                ->findOrFail($request->integer('student_id'));
            abort_unless(EnrollmentController::eligible($student, $locked), 403, 'Check subscription and course level.');
            abort_unless($locked->lessons()->exists(), 422, 'This course has no lessons yet.');
            abort_if($locked->enrollments()->where('user_id', $student->id)->exists(), 409, 'Already enrolled.');
            $enrollment = new Enrollment;
            $enrollment->user_id = $student->id;
            $enrollment->status = 'active';
            $enrollment->enrolled_at = now();
            $locked->enrollments()->save($enrollment);

            return response()->json(['success' => true, 'data' => $enrollment], 201);
        });
    }

    public function removeEnrollment(Request $request, Course $course, int $enrollment)
    {
        return DB::transaction(function () use ($course, $enrollment) {
            $locked = Course::lockForUpdate()->findOrFail($course->id);
            $record = $locked->enrollments()->lockForUpdate()->findOrFail($enrollment);
            // Synchronize with attempts before checking whether the enrollment has history.
            $quizzes = Assessments::forCourse($locked)->orderBy('id')->lockForUpdate()->pluck('id');
            $attempts = DB::table('quiz_attempts')->whereIn('quiz_id', $quizzes)->where('user_id', $record->user_id)->exists();
            $reviews = $locked->reviews()->where('user_id', $record->user_id)->exists();
            abort_if($record->status !== 'active' || $record->progress()->exists() || $attempts || $reviews, 409, 'Enrollment has learning history.');
            $record->delete();

            return response()->noContent();
        });
    }
}
