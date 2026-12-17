<?php

namespace App\Http\Controllers\Api\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Course;
use Illuminate\Http\Request;

class CourseController extends Controller
{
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
