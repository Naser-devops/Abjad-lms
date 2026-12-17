<?php

namespace App\Http\Controllers\Api\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Instructor;

use App\Models\Quiz;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class QuizController extends Controller
{
    public function index(Request $request, Course $course)
    {
        $data = $request->validate(['search' => 'nullable|string|max:200', 'status' => 'nullable|in:draft,published', 'sort_by' => 'nullable|in:id,title,created_at', 'sort_dir' => 'nullable|in:asc,desc', 'page' => 'nullable|integer|min:1', 'per_page' => 'nullable|integer|min:1|max:100']);
        $this->owner($request, $course);
        $query = $course->quizzes()->where('type', 'course');
        if (! empty($data['search'])) {
            $query->where('title', 'like', '%'.$data['search'].'%');
        }
        if (isset($data['status'])) {
            $query->where('status', $data['status']);
        }
        $query->withCount('questions');
        $query->orderBy($data['sort_by'] ?? 'created_at', $data['sort_dir'] ?? 'desc')->orderBy('id');

        return response()->json(['success' => true, 'data' => $query->paginate($data['per_page'] ?? 10)->withQueryString()]);
    }

    public function show(Request $request, Course $course, Quiz $quiz)
    {
        $this->belongs($course, $quiz);
        $this->owner($request, $course);
        $quiz->load(['questions' => fn ($q) => $q->orderBy('sort_order')]);
        $quiz->questions->each->makeVisible('correct_answer');

        return response()->json(['success' => true, 'data' => $quiz]);
    }

    public function store(Request $request, Course $course)
    {
        $this->owner($request, $course);
        $data = $request->validate(['title' => 'required|string|max:255', 'passing_score' => 'nullable|numeric|between:0,100', 'max_attempts' => 'nullable|integer|min:1', 'time_limit_minutes' => 'nullable|integer|min:1']);
        $quiz = new Quiz(['title' => $data['title']]);
        $quiz->type = 'course';
        $quiz->course_id = $course->id;
        $quiz->status = 'draft';
        $quiz->passing_score = $data['passing_score'] ?? null;
        $quiz->max_attempts = $data['max_attempts'] ?? null;
        $quiz->time_limit_minutes = $data['time_limit_minutes'] ?? null;
        $quiz->save();

        return response()->json(['success' => true, 'data' => $quiz], 201);
    }

    public function update(Request $request, Course $course, Quiz $quiz)
    {
        $this->owner($request, $course);
        $this->belongs($course, $quiz);
        if ($quiz->quizAttempts()->exists()) {
            return response()->json(['success' => false, 'message' => 'Quiz already has attempts.'], 409);
        }
        $data = $request->validate(['title' => 'sometimes|required|string|max:255', 'passing_score' => 'nullable|numeric|between:0,100', 'max_attempts' => 'nullable|integer|min:1', 'time_limit_minutes' => 'nullable|integer|min:1', 'status' => 'nullable|in:draft,published']);
        $quiz->fill($data);
        foreach (['passing_score', 'max_attempts', 'time_limit_minutes', 'status'] as $field) {
            if (array_key_exists($field, $data)) {
                $quiz->$field = $data[$field];
            }
        }
        if (($data['status'] ?? null) === 'published' && ! $quiz->questions()->exists()) {
            return response()->json(['success' => false, 'message' => 'Add questions before publishing.'], 409);
        }
        $quiz->save();

        return response()->json(['success' => true, 'data' => $quiz]);
    }

    public function destroy(Request $request, Course $course, Quiz $quiz)
    {
        $this->owner($request, $course);
        $this->belongs($course, $quiz);
        if ($quiz->quizAttempts()->exists()) {
            return response()->json(['success' => false, 'message' => 'Quiz has attempts.'], 409);
        }
        DB::transaction(function () use ($quiz) {
            $quiz->questions()->delete();
            $quiz->delete();
        });

        return response()->noContent();
    }

    public function attempts(Request $request, Course $course, Quiz $quiz)
    {
        $this->belongs($course, $quiz);
        $data = $request->validate(['page' => 'nullable|integer|min:1', 'per_page' => 'nullable|integer|min:1|max:100']);
        $this->owner($request, $course);
        $query = $quiz->quizAttempts()->with('user:id,name')->orderByDesc('submitted_at');

        return response()->json(['success' => true, 'data' => $query->paginate($data['per_page'] ?? 10)->withQueryString()]);
    }

    private function owner(Request $request, Course $course): void
    {
        abort_unless($request->user() instanceof Instructor && $request->user()->id === $course->instructor_id, 403);
    }

    private function belongs(Course $course, Quiz $quiz): void
    {
        abort_unless($quiz->course_id === $course->id && $quiz->type === 'course', 404);
    }
}
