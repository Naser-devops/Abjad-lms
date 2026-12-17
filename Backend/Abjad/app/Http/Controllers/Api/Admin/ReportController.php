<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Instructor;
use App\Models\Level;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class ReportController extends Controller
{
    public function users(Request $request)
    {
        $dates = $this->dates($request);
        $students = $this->filterDates(User::query(), $dates);
        $instructors = $this->filterDates(Instructor::query(), $dates);

        return response()->json(['success' => true, 'data' => [
            'student_registrations' => (clone $students)->count(),
            'instructor_registrations' => (clone $instructors)->count(),
            'students_by_status' => $this->statusCounts($students, ['active', 'suspended']),
            'instructors_by_status' => $this->statusCounts($instructors, ['active', 'suspended']),
            'monthly_students' => $this->monthly(User::class, 'created_at', $dates),
            'monthly_instructors' => $this->monthly(Instructor::class, 'created_at', $dates),
        ]]);
    }

    public function courses(Request $request)
    {
        $dates = $this->dates($request);
        $courses = $this->filterDates(Course::query(), $dates);
        $categories = Category::withCount(['courses' => fn ($q) => $this->filterDates($q, $dates)])->get(['id', 'name']);
        $levels = Level::withCount(['courses' => fn ($q) => $this->filterDates($q, $dates)])->orderBy('sort_order')->get(['id', 'name']);

        return response()->json(['success' => true, 'data' => [
            'total_courses' => (clone $courses)->count(),
            'by_status' => $this->statusCounts($courses, ['draft', 'published', 'archived']),
            'by_category' => $categories->map(fn ($c) => ['name' => $c->name, 'count' => $c->courses_count]),
            'by_level' => $levels->map(fn ($l) => ['name' => $l->name, 'count' => $l->courses_count]),
            'most_enrolled' => (clone $courses)->withCount('enrollments')->orderByDesc('enrollments_count')->limit(5)->get(),
        ]]);
    }

    public function enrollments(Request $request)
    {
        $dates = $this->dates($request);
        $query = $this->filterDates(Enrollment::query(), $dates, 'enrolled_at');
        $total = (clone $query)->count();
        $completed = (clone $query)->where('status', 'completed')->count();

        return response()->json(['success' => true, 'data' => [
            'total_enrollments' => $total,
            'active_enrollments' => (clone $query)->where('status', 'active')->count(),
            'completed_enrollments' => $completed,
            'completion_rate' => $total > 0 ? round($completed * 100 / $total, 2) : 0,
            'monthly_enrollments' => $this->monthly(Enrollment::class, 'enrolled_at', $dates),
        ]]);
    }

    public function levels(Request $request)
    {
        $dates = $this->dates($request);
        $students = $this->filterDates(User::query(), $dates);
        $levels = Level::withCount(['users' => fn ($q) => $this->filterDates($q, $dates)])->orderBy('sort_order')->get(['id', 'name']);

        return response()->json(['success' => true, 'data' => [
            'students_by_level' => $levels->map(fn ($l) => ['name' => $l->name, 'count' => $l->users_count]),
            'placement_completed' => (clone $students)->where('placement_test_taken', true)->count(),
            'placement_not_completed' => (clone $students)->where('placement_test_taken', false)->count(),
        ]]);
    }

    public function export(Request $request, string $report)
    {
        abort_unless(in_array($report, ['users', 'courses', 'enrollments', 'levels'], true), 404);
        $dates = $this->dates($request);
        $rows = [['group', 'name', 'count']];
        if ($report === 'users') {
            foreach (['student' => User::class, 'instructor' => Instructor::class] as $role => $model) {
                $counts = $this->statusCounts($this->filterDates($model::query(), $dates), ['active', 'suspended']);
                foreach ($counts as $status => $count) {
                    $rows[] = [$role, $status, $count];
                }
            }
        } elseif ($report === 'courses') {
            foreach ($this->statusCounts($this->filterDates(Course::query(), $dates), ['draft', 'published', 'archived']) as $status => $count) {
                $rows[] = ['course_status', $status, $count];
            }
            $categories = Category::withCount(['courses' => fn ($q) => $this->filterDates($q, $dates)])->get();
            foreach ($categories as $category) {
                $rows[] = ['category', $category->name, $category->courses_count];
            }
        } elseif ($report === 'enrollments') {
            $query = $this->filterDates(Enrollment::query(), $dates, 'enrolled_at');
            foreach ($this->statusCounts($query, ['active', 'completed']) as $status => $count) {
                $rows[] = ['enrollment_status', $status, $count];
            }
        } else {
            $levels = Level::withCount(['users' => fn ($q) => $this->filterDates($q, $dates)])->get();
            foreach ($levels as $level) {
                $rows[] = ['level', $level->name, $level->users_count];
            }
        }

        return response()->streamDownload(function () use ($rows) {
            $file = fopen('php://output', 'w');
            foreach ($rows as $row) {
                fputcsv($file, array_map(function ($value) {
                    $text = (string) $value;

                    return preg_match('/^\s*[=+\-@]/u', $text) || preg_match('/^[\t\r]/', $text) ? "'".$text : $text;
                }, $row));
            }
            fclose($file);
        }, $report.'-report.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    private function dates(Request $request): array
    {
        return $request->validate(['date_from' => 'nullable|date', 'date_to' => 'nullable|date|after_or_equal:date_from']);
    }

    private function filterDates($query, array $dates, string $column = 'created_at')
    {
        if (isset($dates['date_from'])) {
            $query->whereDate($column, '>=', $dates['date_from']);
        }
        if (isset($dates['date_to'])) {
            $query->whereDate($column, '<=', $dates['date_to']);
        }

        return $query;
    }

    private function statusCounts($query, array $statuses): array
    {
        $counts = [];
        foreach ($statuses as $status) {
            $counts[$status] = (clone $query)->where('status', $status)->count();
        }

        return $counts;
    }

    private function monthly(string $model, string $column, array $dates): array
    {
        $months = [];
        $values = [];
        $lastMonth = isset($dates['date_to']) ? Carbon::parse($dates['date_to'])->startOfMonth() : Carbon::now()->startOfMonth();
        for ($offset = 5; $offset >= 0; $offset--) {
            $start = $lastMonth->copy()->subMonths($offset);
            $end = $start->copy()->endOfMonth();
            $query = $this->filterDates($model::query()->whereBetween($column, [$start, $end]), $dates, $column);
            $months[] = $start->format('Y-m');
            $values[] = $query->count();
        }

        return ['labels' => $months, 'values' => $values];
    }
}
