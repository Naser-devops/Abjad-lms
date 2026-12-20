<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Api\Student\EnrollmentController;
use App\Http\Controllers\Controller;
use App\Http\Middleware\EnsureInstructorApproved;
use App\Models\Course;
use App\Models\Instructor;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class LessonController extends Controller
{
    public function index(Request $request, Course $course)
    {
        $data = $request->validate([
            'search' => 'nullable|string|max:200',
            'sort_by' => 'nullable|in:id,title,sort_order,created_at',
            'sort_dir' => 'nullable|in:asc,desc',
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|min:1|max:100',
        ]);
        $viewer = Auth::guard('sanctum')->user();
        $isOwner = $viewer instanceof Instructor
            && $viewer->id === $course->instructor_id
            && EnsureInstructorApproved::allows($viewer);
        $canContinue = $course->status === 'archived' && $viewer instanceof User
            && EnrollmentController::canStudy($viewer, $course);
        if ($course->status !== 'published' && ! $isOwner && ! $canContinue) {
            abort(404);
        }
        $query = $course->lessons()
            ->select('id', 'course_id', 'title', 'description', 'duration_seconds', 'sort_order', 'created_at', 'updated_at');
        if (! empty($data['search'])) {
            $query->where('title', 'like', '%'.$data['search'].'%');
        }
        $query->reorder($data['sort_by'] ?? 'sort_order', $data['sort_dir'] ?? 'asc')->orderBy('id');

        return response()->json(['success' => true, 'data' => $query
            ->paginate($data['per_page'] ?? 10)->withQueryString()]);
    }

    public function show(Request $request, Course $course, Lesson $lesson)
    {
        abort_unless($lesson->course_id === $course->id, 404);
        $viewer = Auth::guard('sanctum')->user();
        $owner = $viewer instanceof Instructor
            && $viewer->id === $course->instructor_id
            && EnsureInstructorApproved::allows($viewer);
        $enrolled = $viewer instanceof User && EnrollmentController::canStudy($viewer, $course, $lesson);
        if (! $owner && ! $enrolled) {
            abort(403);
        }

        return response()->json(['success' => true, 'data' => $lesson->load(['quizzes' => fn ($query) => $query
            ->where('status', 'published')->select('id', 'lesson_id', 'title', 'type')->orderBy('id')])]);
    }
}
