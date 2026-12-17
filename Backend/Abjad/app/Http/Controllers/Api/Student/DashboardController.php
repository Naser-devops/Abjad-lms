<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\Progress;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function student(Request $request)
    {
        $student = $request->user();
        $enrollments = $student->enrollments();
        $totalLessons = Lesson::whereIn('course_id', (clone $enrollments)->select('course_id'))->count();
        $completedLessons = Progress::whereHas('enrollment', fn ($q) => $q
            ->where('user_id', $student->id))
            ->where('is_completed', true)->count();

        return response()->json(['success' => true, 'data' => [
            'enrolled_courses' => (clone $enrollments)->count(),
            'completed_courses' => (clone $enrollments)->where('status', 'completed')->count(),
            'overall_learning_progress' => $totalLessons > 0 ? round($completedLessons * 100 / $totalLessons, 2) : 0,
            'recent_courses' => (clone $enrollments)
                ->with('course:id,title,thumbnail,status')
                ->withCount(['progress as completed_lessons_count' => fn ($q) => $q
                    ->where('is_completed', true)])
                ->latest('enrolled_at')->limit(5)
                ->get(),
            'recent_quiz_results' => $student->quizAttempts()
                ->whereNotNull('submitted_at')
                ->with('quiz:id,title')
                ->latest('submitted_at')->limit(5)
                ->get(),
            'level' => $student->level,
            'placement_test_taken' => $student->placement_test_taken,
            'placement_result' => $student->quizAttempts()
                ->whereHas('quiz', fn ($q) => $q
                    ->where('type', 'placement'))
                ->latest('submitted_at')->first(),
            'recommended_courses' => Course::where('status', 'published')
                ->where('level_id', $student->level_id)
                ->latest()->limit(5)
                ->get(),
        ]]);
    }
}
