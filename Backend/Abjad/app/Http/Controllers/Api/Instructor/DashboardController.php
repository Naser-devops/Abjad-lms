<?php

namespace App\Http\Controllers\Api\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Lesson;
use App\Services\Instructor\Analytics;
use App\Services\Instructor\Funds;
use Illuminate\Http\Request;

// Combine learning activity and recorded earnings for one instructor.
class DashboardController extends Controller
{
    public function instructor(Request $request, Funds $funds)
    {
        $currency = $request->validate(['currency' => 'regex:/^[A-Z]{3}$/D'])['currency'] ?? 'USD';
        $owner = $request->user();
        $analytics = new Analytics($owner);
        $summary = $analytics->summary();
        // Each enrolled student has one assignment per lesson, including unwatched lessons.
        $assignments = $analytics->enrollments()
            ->join('lessons', 'lessons.course_id', '=', 'enrollments.course_id')->count();
        $completed = $analytics->progress()->where('is_completed', true)->count();
        $counts = $owner->courses()
            ->selectRaw('status,count(*) as total')
            ->groupBy('status')->pluck('total', 'status');
        $monthly = $owner->instructorEarnings()
            ->where('currency', $currency)
            ->orderBy('period_month')
            ->get(['period_month', 'amount']);

        $statistics = [
            'total_courses' => $counts->sum(),
            'published_courses' => $counts['published'] ?? 0,
            'draft_courses' => $counts['draft'] ?? 0,
            'archived_courses' => $counts['archived'] ?? 0,
            // Count each learner once across all owned courses.
            'enrolled_students' => $analytics->enrollments()->distinct()->count('user_id'),
            'completed_enrollments' => $analytics->enrollments()->where('status', 'completed')->count(),
            'total_lessons' => Lesson::whereIn('course_id', $owner->courses()->select('id'))->count(),
            'total_quizzes' => $summary['quiz_performance']->count(),
            'student_progress' => [
                'completed_lessons' => $completed,
                'total_lesson_assignments' => $assignments,
                'percentage' => Analytics::rate($completed, $assignments),
            ],
            'average_course_rating' => $owner->reviews()->avg('course_rating'),
            'average_instructor_rating' => $owner->reviews()->avg('instructor_rating'),
            'monthly_enrollments' => $analytics->enrollments()
                ->selectRaw('substr(enrolled_at,1,7) as month,count(*) as total')
                ->groupBy('month')
                ->orderBy('month')
                ->get(),
            'earnings_chart' => $monthly,
            'recent_courses' => $owner->courses()->latest()->limit(5)->get(),
            'recent_reviews' => $owner->reviews()->latest('reviews.created_at')->limit(5)->get(),
            'recent_enrollments' => $analytics->enrollments()
                ->with(['user:id,name', 'course:id,title'])
                ->latest('enrolled_at')->limit(5)
                ->get(),
            'top_courses' => $summary['course_performance']
                ->where('enrolled', '>', 0)->sortByDesc('completion_rate')->take(5)->values(),
            'students_needing_support' => $analytics->students()
                ->whereIn('users.id', $analytics->attempts()
                    ->where('is_passed', false)
                    ->select('user_id'))
                ->orderBy('average_score')->limit(5)
                ->get(),
        ];

        return [
            'success' => true,
            'data' => $summary + $funds->summary($owner, $currency) + $statistics,
        ];
    }
}
