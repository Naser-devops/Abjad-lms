<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Course;
use Illuminate\Http\Request;

class CourseController extends Controller
{
    public function index(Request $request)
    {
        $data = $request->validate([
            'search' => 'nullable|string|max:200',
            'category_id' => 'nullable|integer|exists:categories,id',
            'level_id' => 'nullable|integer|exists:levels,id',
            'instructor_id' => 'nullable|integer|exists:instructors,id',
            'status' => 'nullable|in:draft,published,archived',
            'date_field' => 'nullable|in:created_at,published_at',
            'date_from' => 'nullable|date',
            'date_to' => 'nullable|date|after_or_equal:date_from',
            'sort_by' => 'nullable|in:id,title,created_at,published_at',
            'sort_dir' => 'nullable|in:asc,desc',
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|min:1|max:100',
        ]);
        $query = Course::query()->with(['instructor:id,name,email', 'category:id,name', 'level:id,name'])
            ->withCount('enrollments')->withAvg('reviews', 'course_rating');
        if (! empty($data['search'])) {
            $query->where(fn ($q) => $q->where('title', 'like', '%'.$data['search'].'%')
                ->orWhereHas('instructor', fn ($i) => $i->where('name', 'like', '%'.$data['search'].'%')));
        }
        foreach (['category_id', 'level_id', 'instructor_id', 'status'] as $field) {
            if (isset($data[$field])) {
                $query->where($field, $data[$field]);
            }
        }
        $dateField = $data['date_field'] ?? 'created_at';
        if (isset($data['date_from'])) {
            $query->whereDate($dateField, '>=', $data['date_from']);
        }
        if (isset($data['date_to'])) {
            $query->whereDate($dateField, '<=', $data['date_to']);
        }
        $query->orderBy($data['sort_by'] ?? 'created_at', $data['sort_dir'] ?? 'desc')->orderBy('id');

        return response()->json(['success' => true, 'data' => $query->paginate($data['per_page'] ?? 10)->withQueryString()]);
    }

    public function show(Course $course)
    {
        $course->load(['instructor:id,name,email', 'category:id,name', 'level:id,name'])
            ->loadCount(['enrollments', 'enrollments as completed_enrollments_count' => fn ($q) => $q->where('status', 'completed')])
            ->loadAvg('reviews', 'course_rating');
        $course->instructor_rating_average = $course->reviews()->avg('instructor_rating');

        return response()->json(['success' => true, 'data' => $course]);
    }

    public function updateStatus(Request $request, Course $course)
    {
        $data = $request->validate(['status' => 'required|in:archived,draft']);
        if ($data['status'] === 'draft' && $course->status !== 'archived') {
            return response()->json(['success' => false, 'message' => 'Only archived courses can be restored to draft.'], 409);
        }
        $course->status = $data['status'];
        $course->published_at = null;
        $course->save();

        return response()->json(['success' => true, 'data' => $course]);
    }
}
