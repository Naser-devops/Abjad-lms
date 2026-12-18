<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Api\Student\EnrollmentController;
use App\Http\Controllers\Controller;
use App\Http\Middleware\EnsureInstructorApproved;
use App\Models\Admin;
use App\Models\Course;
use App\Models\Instructor;
use App\Models\User;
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
        $isInstructor = $viewer instanceof Instructor && EnsureInstructorApproved::allows($viewer);
        if ($isInstructor) {
            // Owners manage archived courses through the instructor list only.
            $query->where('instructor_id', $viewer->id)->where('status', '!=', 'archived');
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
        $isOwner = $viewer instanceof Instructor
            && $viewer->id === $course->instructor_id
            && EnsureInstructorApproved::allows($viewer);
        $canContinue = $course->status === 'archived' && $viewer instanceof User
            && EnrollmentController::canStudy($viewer, $course);
        if ($course->status !== 'published' && ! $isOwner && ! $canContinue && ! ($viewer instanceof Admin)) {
            abort(404);
        }
        $course->load(['instructor:id,name', 'category:id,name', 'level:id,name'])->loadCount('enrollments');
        if ($course->instructor) {
            $course->instructor->setAttribute(
                'has_public_profile',
                Instructor::query()->publiclyListed()->whereKey($course->instructor_id)->exists(),
            );
        }

        return response()->json(['success' => true, 'data' => $course]);
    }
}
