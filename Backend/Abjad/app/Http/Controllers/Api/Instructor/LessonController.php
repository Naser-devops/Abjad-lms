<?php

namespace App\Http\Controllers\Api\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Lesson;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class LessonController extends Controller
{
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
