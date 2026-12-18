<?php

namespace App\Http\Controllers\Api\Instructor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Instructor\LessonRequest;
use App\Http\Resources\Instructor\LessonResource;
use App\Models\Course;
use App\Models\Lesson;
use App\Services\Instructor\Sequence;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

// Manage ordered YouTube lessons within an owned course.
class LessonController extends Controller
{
    public function index(Course $course)
    {
        return ['success' => true, 'data' => LessonResource::collection($course->lessons)];
    }

    public function show(Course $course, Lesson $lesson)
    {
        return ['success' => true, 'data' => new LessonResource($lesson)];
    }

    public function store(LessonRequest $request, Course $course)
    {
        return DB::transaction(function () use ($course, $request) {
            Course::lockForUpdate()->findOrFail($course->id);
            $data = $request->lessonData();
            // Serialize appends so two requests cannot claim the same position.
            $next = $course->lessons()->count() + 1;
            abort_if(isset($data['sort_order']) && (int) $data['sort_order'] !== $next, 422, 'Append lessons in order or use reorder.');
            $data['sort_order'] = $next;
            $lesson = $course->lessons()->create($data);
            // Preserve every lesson completion. The new lesson is now outstanding.
            $course->enrollments()->where('status', 'completed')
                ->update(['status' => 'active', 'completed_at' => null]);

            return response()->json($this->show($course, $lesson), 201);
        });
    }

    public function update(LessonRequest $request, Course $course, Lesson $lesson)
    {
        $data = $request->lessonData();
        abort_if(isset($data['sort_order']) && (int) $data['sort_order'] !== (int) $lesson->sort_order, 422, 'Use reorder to change lesson order.');
        unset($data['sort_order']);
        $lesson->update($data);

        return $this->show($course, $lesson);
    }

    public function reorder(Request $request, Course $course, Sequence $sequence)
    {
        $data = $request->validate(['ids' => 'required|array|list', 'ids.*' => 'required|integer|distinct']);
        DB::transaction(function () use ($course, $sequence, $data) {
            Course::lockForUpdate()->findOrFail($course->id);
            $sequence->reorder($course->lessons(), $data['ids']);
        });

        return $this->index($course);
    }

    public function destroy(Course $course, Lesson $lesson, Sequence $sequence)
    {
        return DB::transaction(function () use ($course, $lesson, $sequence) {
            $course = Course::lockForUpdate()->findOrFail($course->id);
            $lesson = $course->lessons()->findOrFail($lesson->id);
            abort_if($course->lessons()->count() === 1
                && ($course->status === 'published' || $course->enrollments()->exists()),
                409, 'Keep at least one lesson in a published or enrolled course.');
            abort_if($lesson->progress()->exists() || $lesson->quizzes()->exists(), 409, 'Lesson has progress or quizzes.');
            $lesson->delete();
            $remaining = $course->lessons()->pluck('id')->all();
            $sequence->reorder($course->lessons(), $remaining);
            if ($remaining) {
                $course->enrollments()->where('status', 'active')
                    ->whereHas('progress', fn ($q) => $q->where('is_completed', true)
                        ->whereIn('lesson_id', $remaining), '=', count($remaining))
                    ->update(['status' => 'completed', 'completed_at' => now()]);
            }

            return response()->noContent();
        });
    }
}
