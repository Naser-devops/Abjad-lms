<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\Progress;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class EnrollmentController extends Controller
{
    public function index(Request $request)
    {
        $data = $request->validate([
            'search' => 'nullable|string|max:200',
            'status' => 'nullable|in:active,completed',
            'course_id' => 'nullable|integer|exists:courses,id',
            'sort_by' => 'nullable|in:id,enrolled_at,completed_at',
            'sort_dir' => 'nullable|in:asc,desc',
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|min:1|max:100',
        ]);
        $query = Enrollment::query()
            ->where('user_id', $request->user()->id)
            ->whereHas('course', fn ($query) => $query
                ->whereIn('status', ['published', 'archived']))
            ->with('course:id,title,thumbnail,level_id,instructor_id,status')
            ->withCount(['progress as completed_lessons_count' => fn ($q) => $q
                ->where('is_completed', true)]);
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

        return response()->json(['success' => true, 'data' => $query
            ->paginate($data['per_page'] ?? 10)->withQueryString()]);
    }

    public function store(Request $request, Course $course)
    {
        return DB::transaction(function () use ($request, $course) {
            // Recheck the status after any concurrent archive or delete finishes.
            $course = Course::lockForUpdate()->findOrFail($course->id);
            abort_unless($course->status === 'published', 404);
            $student = $request->user();
            abort_unless(self::eligible($student, $course), 403, 'Check your subscription and course level.');
            abort_if($course->enrollments()->where('user_id', $student->id)->exists(), 409, 'Already enrolled.');

            $enrollment = new Enrollment;
            $enrollment->user_id = $student->id;
            $enrollment->status = 'active';
            $enrollment->enrolled_at = now();
            $course->enrollments()->save($enrollment);

            return response()->json(['success' => true, 'data' => $enrollment], 201);
        });
    }

    // Protected content always requires an existing enrollment, even after renewal.
    public static function canStudy(User $student, Course $course, ?Lesson $lesson = null): bool
    {
        if (! self::eligible($student, $course)) {
            return false;
        }
        $enrollment = $student->enrollments()->where('course_id', $course->id)->first();
        if (! $enrollment) {
            return false;
        }
        if (! $lesson) {
            return true;
        }

        // A later lesson unlocks when every earlier lesson in this course is complete.
        return $lesson->course_id === $course->id && ! $course->lessons()
            ->where('sort_order', '<', $lesson->sort_order)
            ->whereNotIn('id', $enrollment->progress()->where('is_completed', true)->select('lesson_id'))
            ->exists();
    }

    private static function eligible(User $student, Course $course): bool
    {
        if ($student->status !== 'active' || ! in_array($course->status, ['published', 'archived'], true)) {
            return false;
        }
        // A later level change does not revoke access to an archived enrollment.
        if ($course->status === 'published' && $student->level->sort_order < $course->level->sort_order) {
            return false;
        }

        $now = now();

        return $student->subscriptions()
            ->where('starts_at', '<=', $now)
            ->where('ends_at', '>', $now)
            ->where(function ($query) use ($now) {
                $query->where('status', 'active')->orWhere(function ($trial) use ($now) {
                    $trial->where('status', 'trialing')
                        ->where(fn ($start) => $start->whereNull('trial_starts_at')->orWhere('trial_starts_at', '<=', $now))
                        ->where(fn ($end) => $end->whereNull('trial_ends_at')->orWhere('trial_ends_at', '>', $now));
                });
            })->exists();
    }

    public function show(Request $request, Enrollment $enrollment)
    {
        abort_unless($enrollment->user_id === $request->user()->id, 403);
        abort_unless($enrollment->course && self::canStudy($request->user(), $enrollment->course), 403);
        $enrollment->load(['course:id,title,thumbnail,status', 'progress.lesson:id,title,course_id']);

        return response()->json(['success' => true, 'data' => $enrollment]);
    }

    public function completeLesson(Request $request, Enrollment $enrollment, Lesson $lesson)
    {
        abort_unless($enrollment->user_id === $request->user()->id, 403);
        abort_unless($lesson->course_id === $enrollment->course_id, 404);
        abort_unless($enrollment->course && self::canStudy($request->user(), $enrollment->course, $lesson), 403);
        DB::transaction(function () use ($enrollment, $lesson) {
            $enrollment = Enrollment::lockForUpdate()->findOrFail($enrollment->id);
            $progress = Progress::where('enrollment_id', $enrollment->id)->where('lesson_id', $lesson->id)->first();
            if (! $progress) {
                $progress = new Progress;
                $progress->enrollment_id = $enrollment->id;
                $progress->lesson_id = $lesson->id;
            }
            $progress->is_completed = true;
            $progress->completed_at ??= now();
            $progress->save();
            // Only lessons from the enrolled course count toward completion.
            $remaining = $enrollment->course->lessons()
                ->whereNotIn('id', $enrollment->progress()->where('is_completed', true)->select('lesson_id'))
                ->exists();
            if (! $remaining) {
                $enrollment->status = 'completed';
                $enrollment->completed_at ??= now();
                $enrollment->save();
            }
        });

        $result = $enrollment->fresh()->loadCount([
            'progress as completed_lessons_count' => fn ($query) => $query->where('is_completed', true),
        ]);

        return response()->json(['success' => true, 'data' => $result]);
    }
}
