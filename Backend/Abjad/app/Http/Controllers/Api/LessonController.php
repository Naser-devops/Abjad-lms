<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Instructor;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;

class LessonController extends Controller
{
    public function index(Request $request, Course $course)
    {
        $data = $request->validate(['search' => 'nullable|string|max:200', 'sort_by' => 'nullable|in:id,title,sort_order,created_at', 'sort_dir' => 'nullable|in:asc,desc', 'page' => 'nullable|integer|min:1', 'per_page' => 'nullable|integer|min:1|max:100']);
        $viewer = Auth::guard('sanctum')->user();
        $isOwner = $viewer instanceof Instructor && $viewer->id === $course->instructor_id && $viewer->status === 'active' && $viewer->approval_status === 'approved';
        if (! $isOwner && $course->status !== 'published') {
            abort(404);
        }
        $query = $course->lessons()->select('id', 'course_id', 'title', 'description', 'duration_seconds', 'sort_order', 'created_at', 'updated_at');
        if (! empty($data['search'])) {
            $query->where('title', 'like', '%'.$data['search'].'%');
        }
        $query->reorder($data['sort_by'] ?? 'sort_order', $data['sort_dir'] ?? 'asc')->orderBy('id');

        return response()->json(['success' => true, 'data' => $query->paginate($data['per_page'] ?? 10)->withQueryString()]);
    }

    public function show(Request $request, Course $course, Lesson $lesson)
    {
        abort_unless($lesson->course_id === $course->id, 404);
        $viewer = Auth::guard('sanctum')->user();
        $owner = $viewer instanceof Instructor && $viewer->id === $course->instructor_id && $viewer->status === 'active' && $viewer->approval_status === 'approved';
        $enrolled = $viewer instanceof User && $viewer->status === 'active'
            && $course->enrollments()->where('user_id', $viewer->id)->exists();
        if (! $owner && ! $enrolled) {
            abort(403);
        }

        return response()->json(['success' => true, 'data' => $lesson]);
    }

    public function store(Request $request, Course $course)
    {
        $this->owner($request, $course);
        $data = $request->validate(['title' => 'required|string|max:255', 'description' => 'nullable|string', 'video_url' => 'required|string|max:500', 'duration_seconds' => 'required|integer|min:0', 'sort_order' => ['required', 'integer', 'min:0', Rule::unique('lessons')->where('course_id', $course->id)]]);
        $lesson = $course->lessons()->create($data);

        return response()->json(['success' => true, 'data' => $lesson], 201);
    }

    public function update(Request $request, Course $course, Lesson $lesson)
    {
        $this->owner($request, $course);
        abort_unless($lesson->course_id === $course->id, 404);
        $data = $request->validate(['title' => 'sometimes|required|string|max:255', 'description' => 'nullable|string', 'video_url' => 'sometimes|required|string|max:500', 'duration_seconds' => 'sometimes|required|integer|min:0', 'sort_order' => ['sometimes', 'required', 'integer', 'min:0', Rule::unique('lessons')->where('course_id', $course->id)->ignore($lesson->id)]]);
        $lesson->update($data);

        return response()->json(['success' => true, 'data' => $lesson]);
    }

    public function destroy(Request $request, Course $course, Lesson $lesson)
    {
        $this->owner($request, $course);
        abort_unless($lesson->course_id === $course->id, 404);
        if ($lesson->progress()->exists() || $lesson->quizzes()->exists()) {
            return response()->json(['success' => false, 'message' => 'Lesson has progress or quizzes.'], 409);
        }
        $lesson->delete();

        return response()->noContent();
    }

    private function owner(Request $request, Course $course): void
    {
        abort_unless($course->instructor_id === $request->user()->id, 403);
    }
}
