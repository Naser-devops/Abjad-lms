<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Instructor;
use App\Models\Lesson;
use App\Models\Payment;
use App\Models\Progress;
use App\Models\Quiz;
use App\Models\QuizAttempt;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function student(Request $request)
    {
        $student = $request->user();
        $enrollments = $student->enrollments();
        $totalLessons = Lesson::whereIn('course_id', (clone $enrollments)->select('course_id'))->count();
        $completedLessons = Progress::whereHas('enrollment', fn ($q) => $q->where('user_id', $student->id))->where('is_completed', true)->count();

        return response()->json(['success' => true, 'data' => [
            'enrolled_courses' => (clone $enrollments)->count(),
            'completed_courses' => (clone $enrollments)->where('status', 'completed')->count(),
            'overall_learning_progress' => $totalLessons > 0 ? round($completedLessons * 100 / $totalLessons, 2) : 0,
            'recent_courses' => (clone $enrollments)->with('course:id,title,thumbnail')->withCount(['progress as completed_lessons_count' => fn ($q) => $q->where('is_completed', true)])->latest('enrolled_at')->limit(5)->get(),
            'recent_quiz_results' => $student->quizAttempts()->whereNotNull('submitted_at')->with('quiz:id,title')->latest('submitted_at')->limit(5)->get(),
            'level' => $student->level,
            'placement_test_taken' => $student->placement_test_taken,
            'placement_result' => $student->quizAttempts()->whereHas('quiz', fn ($q) => $q->where('type', 'placement'))->latest('submitted_at')->first(),
            'recommended_courses' => Course::where('status', 'published')->where('level_id', $student->level_id)->latest()->limit(5)->get(),
        ]]);
    }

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

    public function admin()
    {
        return response()->json(['success' => true, 'data' => [
            'total_users' => User::count() + Instructor::count(),
            'total_students' => User::count(),
            'total_instructors' => Instructor::count(),
            'total_courses' => Course::count(),
            'pending_instructors' => Instructor::where('approval_status', 'pending')->count(),
            'total_enrollments' => Enrollment::count(),
            'completed_enrollments' => Enrollment::where('status', 'completed')->count(),
            'confirmed_revenue' => Payment::where('status', 'paid')->sum('amount'),
            'recent_students' => User::latest()->limit(5)->get(),
            'recent_instructors' => Instructor::latest()->limit(5)->get(),
            'top_courses' => Course::withCount('enrollments')->orderByDesc('enrollments_count')->limit(5)->get(),
            'enrollments_by_status' => [
                'labels' => ['active', 'completed'],
                'values' => [Enrollment::where('status', 'active')->count(), Enrollment::where('status', 'completed')->count()],
            ],
        ]]);
    }
}
