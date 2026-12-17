<?php

namespace App\Http\Controllers\Api\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Enrollment;
use App\Models\Progress;
use App\Models\Quiz;
use App\Models\QuizAttempt;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function instructor(Request $request)
    {
        $instructor = $request->user();
        $courses = $instructor->courses();
        $enrollments = Enrollment::whereIn('course_id', (clone $courses)->select('id'));
        $totalLessonAssignments = DB::table('enrollments')->join('lessons', 'lessons.course_id', '=', 'enrollments.course_id')
            ->whereIn('enrollments.course_id', (clone $courses)->select('id'))->count();
        $completedLessons = Progress::where('is_completed', true)->whereHas('enrollment', fn ($q) => $q->whereIn('course_id', (clone $courses)->select('id')))->count();

        return response()->json(['success' => true, 'data' => [
            'total_courses' => (clone $courses)->count(),
            'published_courses' => (clone $courses)->where('status', 'published')->count(),
            'draft_courses' => (clone $courses)->where('status', 'draft')->count(),
            'enrolled_students' => (clone $enrollments)->distinct()->count('user_id'),
            'completed_enrollments' => (clone $enrollments)->where('status', 'completed')->count(),
            'student_progress' => [
                'completed_lessons' => $completedLessons,
                'total_lesson_assignments' => $totalLessonAssignments,
                'percentage' => $totalLessonAssignments > 0 ? round($completedLessons * 100 / $totalLessonAssignments, 2) : 0,
            ],
            'total_quizzes' => Quiz::whereIn('course_id', (clone $courses)->select('id'))->count(),
            'average_quiz_score' => QuizAttempt::whereHas('quiz', fn ($q) => $q->whereIn('course_id', (clone $courses)->select('id')))->avg('score'),
            'average_course_rating' => $instructor->reviews()->avg('course_rating'),
            'average_instructor_rating' => $instructor->reviews()->avg('instructor_rating'),
            'recent_enrollments' => (clone $enrollments)->with(['user:id,name', 'course:id,title'])->latest('enrolled_at')->limit(5)->get(),
        ]]);
    }
}
