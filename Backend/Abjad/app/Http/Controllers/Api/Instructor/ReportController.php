<?php

namespace App\Http\Controllers\Api\Instructor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Instructor\ReportRequest;
use App\Services\Instructor\Analytics;

// Report on the instructor's enrollment cohort and submitted assessments.
class ReportController extends Controller
{
    public function index(ReportRequest $request)
    {
        $analytics = new Analytics($request->user(), $request->validated());

        return [
            'success' => true,
            'data' => $analytics->summary() + ['student_performance' => $analytics->students()->paginate($request->integer('per_page', 15))],
        ];
    }

    public function export(ReportRequest $request)
    {
        $analytics = new Analytics($request->user(), $request->validated());

        return response()->streamDownload(function () use ($analytics) {
            $stream = fopen('php://output', 'w');
            fputcsv($stream, ['Course ID', 'Title', 'Enrollments', 'Completed', 'Watch seconds', 'Completion %'], ',', '"', '');
            foreach ($analytics->performance() as $course) {
                // Neutralize spreadsheet formulas even after spaces or control characters.
                $title = preg_match('/^[\p{Z}\p{C}]*[=+@-]/u', $course->title) ? "'".$course->title : $course->title;
                fputcsv($stream, [$course->id, $title, $course->enrolled, $course->completed, $course->watch_seconds, $course->completion_rate], ',', '"', '');
            }
            fclose($stream);
        }, 'courses.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }
}
