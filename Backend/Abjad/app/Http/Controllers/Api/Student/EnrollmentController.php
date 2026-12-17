<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\Progress;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class EnrollmentController extends Controller
{
    public function index(Request $request)
    {
        $data = $request->validate(['search' => 'nullable|string|max:200', 'status' => 'nullable|in:active,completed', 'course_id' => 'nullable|integer|exists:courses,id', 'sort_by' => 'nullable|in:id,enrolled_at,completed_at', 'sort_dir' => 'nullable|in:asc,desc', 'page' => 'nullable|integer|min:1', 'per_page' => 'nullable|integer|min:1|max:100']);
        $query = Enrollment::query()->where('user_id', $request->user()->id)->with('course:id,title,thumbnail,level_id,instructor_id')->withCount(['progress as completed_lessons_count' => fn ($q) => $q->where('is_completed', true)]);
        if (! empty($data['search'])) {
            $query->whereHas('course', fn ($q) => $q->where('title', 'like', '%'.$data['search'].'%'));
        }
        if (isset($data['status'])) {
            $query->where('status', $data['status']);
        }
        if (isset($data['course_id'])) {
            $query->where('course_id', $data['course_id']);
        }
        $query->orderBy($data['sort_by'] ?? 'enrolled_at', $data['sort_dir'] ?? 'desc')->orderBy('id');

        return response()->json(['success' => true, 'data' => $query->paginate($data['per_page'] ?? 10)->withQueryString()]);
    }

    public function store(Request $request, Course $course)
    {
        if ($course->status !== 'published') {
            abort(404);
        }
        if ($course->enrollments()->where('user_id', $request->user()->id)->exists()) {
            return response()->json(['success' => false, 'message' => 'Already enrolled.'], 409);
        }
        $enrollment = new Enrollment;
        $enrollment->user_id = $request->user()->id;
        $enrollment->course_id = $course->id;
        $enrollment->status = 'active';
        $enrollment->enrolled_at = now();
        $enrollment->save();

        return response()->json(['success' => true, 'data' => $enrollment], 201);
    }

    public function show(Request $request, Enrollment $enrollment)
    {
        abort_unless($enrollment->user_id === $request->user()->id, 403);
        $enrollment->load(['course:id,title,thumbnail', 'progress.lesson:id,title,course_id']);

        return response()->json(['success' => true, 'data' => $enrollment]);
    }

    public function completeLesson(Request $request, Enrollment $enrollment, Lesson $lesson)
    {
        abort_unless($enrollment->user_id === $request->user()->id, 403);
        abort_unless($lesson->course_id === $enrollment->course_id, 404);
        DB::transaction(function () use ($enrollment, $lesson) {
            $progress = Progress::where('enrollment_id', $enrollment->id)->where('lesson_id', $lesson->id)->first();
            if (! $progress) {
                $progress = new Progress;
                $progress->enrollment_id = $enrollment->id;
                $progress->lesson_id = $lesson->id;
            }
            $progress->is_completed = true;
            $progress->completed_at ??= now();
            $progress->save();
            $lessonCount = $enrollment->course()->first()->lessons()->count();
            if ($lessonCount > 0 && $enrollment->progress()->where('is_completed', true)->count() === $lessonCount) {
                $enrollment->status = 'completed';
                $enrollment->completed_at = now();
                $enrollment->save();
            }
        });

        return response()->json(['success' => true, 'data' => $enrollment->fresh()->loadCount(['progress as completed_lessons_count' => fn ($q) => $q->where('is_completed', true)])]);
    }
}
