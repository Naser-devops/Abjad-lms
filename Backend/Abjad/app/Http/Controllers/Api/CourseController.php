<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\Course;
use App\Models\Instructor;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class CourseController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->validate([
            'search' => 'nullable|string|max:200', 'category_id' => 'nullable|integer|exists:categories,id',
            'level_id' => 'nullable|integer|exists:levels,id', 'instructor_id' => 'nullable|integer|exists:instructors,id',
            'status' => 'nullable|in:draft,published,archived', 'sort_by' => 'nullable|in:id,title,created_at,published_at',
            'sort_dir' => 'nullable|in:asc,desc', 'page' => 'nullable|integer|min:1', 'per_page' => 'nullable|integer|min:1|max:100',
        ]);
        $query = Course::query()->with(['instructor:id,name', 'category:id,name', 'level:id,name'])->withCount('enrollments');
        $viewer = Auth::guard('sanctum')->user();
        $isInstructor = $viewer instanceof Instructor && $viewer->status === 'active' && $viewer->approval_status === 'approved';
        if ($isInstructor) {
            $query->where('instructor_id', $viewer->id);
        } else {
            $query->where('status', 'published');
        }
        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhereHas('instructor', fn ($instructor) => $instructor->where('name', 'like', "%{$search}%"));
            });
        }
        foreach (['category_id', 'level_id', 'instructor_id'] as $column) {
            if (isset($filters[$column])) {
                $query->where($column, $filters[$column]);
            }
        }
        if ($isInstructor && isset($filters['status'])) {
            $query->where('status', $filters['status']);
        }
        $query->orderBy($filters['sort_by'] ?? 'created_at', $filters['sort_dir'] ?? 'desc')->orderBy('id');

        return response()->json(['success' => true, 'data' => $query->paginate($filters['per_page'] ?? 10)->withQueryString()]);
    }

    public function show(Request $request, Course $course)
    {
        $viewer = Auth::guard('sanctum')->user();
        $isOwner = $viewer instanceof Instructor && $viewer->id === $course->instructor_id && $viewer->status === 'active' && $viewer->approval_status === 'approved';
        if ($course->status !== 'published' && ! $isOwner && ! ($viewer instanceof Admin)) {
            abort(404);
        }
        $course->load(['instructor:id,name', 'category:id,name', 'level:id,name'])->loadCount('enrollments');

        return response()->json(['success' => true, 'data' => $course]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'title' => 'required|string|max:255', 'description' => 'required|string', 'thumbnail' => 'required|string|max:255',
            'preview_video' => 'nullable|string|max:500', 'category_id' => 'required|exists:categories,id', 'level_id' => 'required|exists:levels,id',
        ]);
        $course = new Course($data);
        $course->instructor_id = $request->user()->id;
        $course->category_id = $data['category_id'];
        $course->level_id = $data['level_id'];
        $course->status = 'draft';
        $course->save();

        return response()->json(['success' => true, 'data' => $course], 201);
    }

    public function update(Request $request, Course $course)
    {
        $this->owner($request, $course);
        $data = $request->validate([
            'title' => 'sometimes|required|string|max:255', 'description' => 'sometimes|required|string',
            'thumbnail' => 'sometimes|required|string|max:255', 'preview_video' => 'nullable|string|max:500',
            'category_id' => 'sometimes|required|exists:categories,id', 'level_id' => 'sometimes|required|exists:levels,id',
        ]);
        $course->fill($data);
        if (isset($data['category_id'])) {
            $course->category_id = $data['category_id'];
        }
        if (isset($data['level_id'])) {
            $course->level_id = $data['level_id'];
        }
        $course->save();

        return response()->json(['success' => true, 'data' => $course]);
    }

    public function publish(Request $request, Course $course)
    {
        $this->owner($request, $course);
        $request->validate(['status' => 'required|in:draft,published,archived']);
        $course->status = $request->status;
        $course->published_at = $request->status === 'published' ? now() : null;
        $course->save();

        return response()->json(['success' => true, 'data' => $course]);
    }

    public function destroy(Request $request, Course $course)
    {
        $this->owner($request, $course);
        if ($course->enrollments()->exists()) {
            return response()->json(['success' => false, 'message' => 'Course has enrollments. Archive it instead.'], 409);
        }
        $course->delete();

        return response()->noContent();
    }

    private function owner(Request $request, Course $course): void
    {
        abort_unless($course->instructor_id === $request->user()->id, 403);
    }
}
