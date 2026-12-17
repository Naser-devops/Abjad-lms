<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Enrollment;
use Illuminate\Http\Request;

class EnrollmentController extends Controller
{
    public function index(Request $request)
    {
        $data = $request->validate([
            'search' => 'nullable|string|max:200',
            'course_id' => 'nullable|integer|exists:courses,id',
            'student_id' => 'nullable|integer|exists:users,id',
            'instructor_id' => 'nullable|integer|exists:instructors,id',
            'status' => 'nullable|in:active,completed',
            'date_from' => 'nullable|date',
            'date_to' => 'nullable|date|after_or_equal:date_from',
            'sort_by' => 'nullable|in:id,enrolled_at,completed_at,created_at',
            'sort_dir' => 'nullable|in:asc,desc',
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|min:1|max:100',
        ]);
        $query = Enrollment::query()->with(['user:id,name,email', 'course:id,title,instructor_id', 'course.instructor:id,name'])
            ->withCount(['progress as completed_lessons_count' => fn ($q) => $q->where('is_completed', true)]);
        if (! empty($data['search'])) {
            $query->where(function ($q) use ($data) {
                $q->whereHas('user', fn ($u) => $u->where('name', 'like', '%'.$data['search'].'%')->orWhere('email', 'like', '%'.$data['search'].'%'))
                    ->orWhereHas('course', fn ($c) => $c->where('title', 'like', '%'.$data['search'].'%'));
            });
        }
        if (isset($data['course_id'])) {
            $query->where('course_id', $data['course_id']);
        }
        if (isset($data['student_id'])) {
            $query->where('user_id', $data['student_id']);
        }
        if (isset($data['instructor_id'])) {
            $query->whereHas('course', fn ($q) => $q->where('instructor_id', $data['instructor_id']));
        }
        if (isset($data['status'])) {
            $query->where('status', $data['status']);
        }
        if (isset($data['date_from'])) {
            $query->whereDate('enrolled_at', '>=', $data['date_from']);
        }
        if (isset($data['date_to'])) {
            $query->whereDate('enrolled_at', '<=', $data['date_to']);
        }
        $query->orderBy($data['sort_by'] ?? 'enrolled_at', $data['sort_dir'] ?? 'desc')->orderBy('id');

        return response()->json(['success' => true, 'data' => $query->paginate($data['per_page'] ?? 10)->withQueryString()]);
    }

    public function show(Enrollment $enrollment)
    {
        $enrollment->load(['user:id,name,email', 'course:id,title,instructor_id', 'course.instructor:id,name', 'progress.lesson:id,title,course_id']);

        return response()->json(['success' => true, 'data' => $enrollment]);
    }

    public function updateStatus(Request $request, Enrollment $enrollment)
    {
        $data = $request->validate(['status' => 'required|in:active,completed']);
        $lessonCount = $enrollment->course->lessons()->count();
        $completedCount = $enrollment->progress()->where('is_completed', true)->count();
        if ($data['status'] === 'completed' && ($lessonCount === 0 || $completedCount !== $lessonCount)) {
            return response()->json(['success' => false, 'message' => 'Complete all lessons before marking the enrollment completed.'], 409);
        }
        if ($data['status'] === 'active' && $lessonCount > 0 && $completedCount === $lessonCount) {
            return response()->json(['success' => false, 'message' => 'A fully completed enrollment cannot be marked active.'], 409);
        }
        $enrollment->status = $data['status'];
        $enrollment->completed_at = $data['status'] === 'completed' ? ($enrollment->completed_at ?? now()) : null;
        $enrollment->save();

        return response()->json(['success' => true, 'data' => $enrollment]);
    }
}
