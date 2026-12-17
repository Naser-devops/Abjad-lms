<?php

namespace App\Http\Controllers\Api\Instructor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Instructor\ReportRequest;
use App\Services\Instructor\Analytics;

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
}
