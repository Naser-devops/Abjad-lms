<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Instructor;
use App\Models\Level;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Support\Carbon;

class DashboardController extends Controller
{
    public function admin()
    {
        $months = [];
        $studentRegistrations = [];
        $instructorRegistrations = [];
        $courseEnrollments = [];
        for ($offset = 5; $offset >= 0; $offset--) {
            $start = Carbon::now()->startOfMonth()->subMonths($offset);
            $end = $start->copy()->endOfMonth();
            $months[] = $start->format('Y-m');
            $studentRegistrations[] = User::whereBetween('created_at', [$start, $end])->count();
            $instructorRegistrations[] = Instructor::whereBetween('created_at', [$start, $end])->count();
            $courseEnrollments[] = Enrollment::whereBetween('enrolled_at', [$start, $end])->count();
        }
        $levels = Level::withCount('users')->orderBy('sort_order')->get();

        return response()->json(['success' => true, 'data' => [
            'total_users' => User::count() + Instructor::count(),
            'total_students' => User::count(),
            'active_students' => User::where('status', 'active')->count(),
            'suspended_students' => User::where('status', 'suspended')->count(),
            'total_instructors' => Instructor::count(),
            'approved_instructors' => Instructor::whereRelation('application', 'approval_status', 'approved')->count(),
            'pending_instructors' => Instructor::whereRelation('application', 'approval_status', 'pending')->count(),
            'rejected_instructors' => Instructor::whereRelation('application', 'approval_status', 'rejected')->count(),
            'total_courses' => Course::count(),
            'published_courses' => Course::where('status', 'published')->count(),
            'draft_courses' => Course::where('status', 'draft')->count(),
            'archived_courses' => Course::where('status', 'archived')->count(),
            'total_enrollments' => Enrollment::count(),
            'active_enrollments' => Enrollment::where('status', 'active')->count(),
            'completed_enrollments' => Enrollment::where('status', 'completed')->count(),
            'confirmed_revenue' => Payment::where('status', 'paid')->sum('amount'),
            'monthly_student_registrations' => ['labels' => $months, 'values' => $studentRegistrations],
            'monthly_instructor_registrations' => ['labels' => $months, 'values' => $instructorRegistrations],
            'monthly_course_enrollments' => ['labels' => $months, 'values' => $courseEnrollments],
            'enrollments_by_status' => [
                'labels' => ['active', 'completed'],
                'values' => [Enrollment::where('status', 'active')->count(), Enrollment::where('status', 'completed')->count()],
            ],
            'students_by_level' => ['labels' => $levels->pluck('name'), 'values' => $levels->pluck('users_count')],
            'courses_by_status' => [
                'labels' => ['draft', 'published', 'archived'],
                'values' => [Course::where('status', 'draft')->count(), Course::where('status', 'published')->count(), Course::where('status', 'archived')->count()],
            ],
            'recent_students' => User::latest()->limit(5)->get(),
            'recent_instructors' => Instructor::latest()->limit(5)->get(),
            'recent_pending_applications' => Instructor::whereRelation('application', 'approval_status', 'pending')->with('application')->latest()->limit(5)->get(),
            'top_courses' => Course::with('instructor:id,name')->withCount('enrollments')->orderByDesc('enrollments_count')->limit(5)->get(),
        ]]);
    }
}
