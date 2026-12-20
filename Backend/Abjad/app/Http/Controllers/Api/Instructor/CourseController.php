<?php

namespace App\Http\Controllers\Api\Instructor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Instructor\CourseRequest;
use App\Models\Course;
use App\Services\Instructor\Uploads;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

// Manage the authenticated instructor's catalog without changing student history.
class CourseController extends Controller
{
    public function index(Request $request)
    {
        $data = $request->validate([
            'search' => 'string|max:200',
            'category_id' => 'integer',
            'level_id' => 'integer',
            'status' => 'in:draft,published,archived',
            'sort_by' => 'in:id,title,created_at,published_at',
            'sort_dir' => 'in:asc,desc',
            'per_page' => 'integer|between:1,100',
            'page' => 'integer|min:1',
        ]);
        // Scope all filters to courses owned by this account.
        $query = $request->user()->courses()->with(['category', 'level'])->withCount(['lessons', 'enrollments']);
        foreach (['category_id', 'level_id', 'status'] as $key) {
            if (isset($data[$key])) {
                $query->where($key, $data[$key]);
            }
        }
        if (isset($data['search'])) {
            $query->where('title', 'like', '%'.$data['search'].'%');
        }
        $query->orderBy($data['sort_by'] ?? 'created_at', $data['sort_dir'] ?? 'desc')->orderBy('id');

        return ['success' => true, 'data' => $query->paginate($data['per_page'] ?? 15)];
    }

    public function show(Course $course)
    {
        return [
            'success' => true,
            'data' => $course->load(['level', 'category'])->loadCount([
                'lessons', 'enrollments',
                'lessons as lessons_missing_accessibility_count' => fn ($query) => $query
                    ->where(fn ($lesson) => $lesson->whereNull('transcript')->orWhereNull('captions_language')),
            ]),
        ];
    }

    public function store(CourseRequest $request, Uploads $uploads)
    {
        $course = $request->user()->courses()->make();
        $course->status = 'draft';

        return response()->json($this->save($request, $uploads, $course), 201);
    }

    public function update(CourseRequest $request, Course $course, Uploads $uploads)
    {
        return $this->save($request, $uploads, $course);
    }

    private function save(CourseRequest $request, Uploads $uploads, Course $course): array
    {
        $uploads->save($request->validated(), ['thumbnail' => $course->thumbnail], function ($data) use ($course) {
            $course->forceFill($data)->save();
        });

        return ['success' => true, 'data' => $course];
    }

    public function archive(Course $course)
    {
        // Keep every enrollment, lesson, assessment and progress record intact.
        $course->status = 'archived';
        $course->published_at = null;
        $course->save();

        return ['success' => true, 'data' => $course];
    }

    public function publish(Course $course)
    {
        return DB::transaction(function () use ($course) {
            $locked = Course::lockForUpdate()->findOrFail($course->id);
            abort_unless($locked->lessons()->exists(), 409, 'Add a lesson before publishing.');
            if ($locked->status !== 'published') {
                $locked->status = 'published';
                $locked->published_at = now();
                $locked->save();
            }

            return ['success' => true, 'data' => $locked];
        });
    }

    public function destroy(Course $course)
    {
        return DB::transaction(function () use ($course) {
            // Enrollment uses the same lock to prevent a concurrent first registration.
            $locked = Course::lockForUpdate()->findOrFail($course->id);
            abort_if($locked->enrollments()->exists(), 409, 'Course has enrollments. Archive it instead.');
            $locked->delete();

            return response()->noContent();
        });
    }
}
