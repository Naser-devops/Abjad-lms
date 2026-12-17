<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Instructor;
use App\Models\Quiz;
use App\Models\QuizAttempt;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class QuizController extends Controller
{
    public function index(Request $request, Course $course)
    {
        $data = $request->validate(['search' => 'nullable|string|max:200', 'status' => 'nullable|in:draft,published', 'sort_by' => 'nullable|in:id,title,created_at', 'sort_dir' => 'nullable|in:asc,desc', 'page' => 'nullable|integer|min:1', 'per_page' => 'nullable|integer|min:1|max:100']);
        $viewer = $request->user();
        $owner = $viewer instanceof Instructor && $viewer->id === $course->instructor_id;
        if (! $owner && ! $this->enrolled($request, $course)) {
            abort(403);
        }
        $query = $course->quizzes()->where('type', 'course');
        if (! $owner) {
            $query->where('status', 'published')
                ->select('id', 'course_id', 'title', 'type', 'status', 'max_attempts', 'time_limit_minutes', 'created_at');
        }
        if (! empty($data['search'])) {
            $query->where('title', 'like', '%'.$data['search'].'%');
        }
        if ($owner && isset($data['status'])) {
            $query->where('status', $data['status']);
        }
        $query->withCount('questions');
        $query->orderBy($data['sort_by'] ?? 'created_at', $data['sort_dir'] ?? 'desc')->orderBy('id');

        return response()->json(['success' => true, 'data' => $query->paginate($data['per_page'] ?? 10)->withQueryString()]);
    }

    public function show(Request $request, Course $course, Quiz $quiz)
    {
        $this->belongs($course, $quiz);
        $viewer = $request->user();
        $owner = $viewer instanceof Instructor && $viewer->id === $course->instructor_id;
        if (! $owner && ($quiz->status !== 'published' || ! $this->enrolled($request, $course))) {
            abort(403);
        }
        if ($owner) {
            $quiz->load(['questions' => fn ($q) => $q->orderBy('sort_order')]);
            $quiz->questions->each->makeVisible('correct_answer');

            return response()->json(['success' => true, 'data' => $quiz]);
        }

        $questions = $quiz->questions()->select('id', 'quiz_id', 'question_text', 'question_type', 'options', 'image_url', 'audio_url', 'sort_order')->orderBy('sort_order')->get();

        return response()->json(['success' => true, 'data' => [
            'id' => $quiz->id,
            'title' => $quiz->title,
            'type' => $quiz->type,
            'course_id' => $quiz->course_id,
            'max_attempts' => $quiz->max_attempts,
            'time_limit_minutes' => $quiz->time_limit_minutes,
            'questions' => $questions,
        ]]);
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

    public function submit(Request $request, Course $course, Quiz $quiz)
    {
        $this->belongs($course, $quiz);
        if ($quiz->status !== 'published' || ! $this->enrolled($request, $course)) {
            abort(403);
        }
        $data = $request->validate(['answers' => 'required|array', 'answers.*.question_id' => 'required|integer|distinct', 'answers.*.value' => 'required|string|max:500']);
        $questions = $quiz->questions()->orderBy('sort_order')->get();
        if ($questions->isEmpty() || $questions->contains(fn ($q) => ! in_array($q->question_type, ['mcq', 'true_false'], true))) {
            return response()->json(['success' => false, 'message' => 'This quiz contains unsupported automatic grading types.'], 409);
        }
        $answers = collect($data['answers'])->keyBy('question_id');
        if ($answers->count() !== $questions->count() || $questions->contains(fn ($q) => ! $answers->has($q->id))) {
            return response()->json(['success' => false, 'message' => 'Answer every question exactly once.'], 422);
        }
        $studentId = $request->user()->id;
        $attemptNumber = $quiz->quizAttempts()->where('user_id', $studentId)->max('attempt_number') + 1;
        if ($quiz->max_attempts && $attemptNumber > $quiz->max_attempts) {
            return response()->json(['success' => false, 'message' => 'Attempt limit reached.'], 409);
        }
        $earned = 0;
        $total = 0;
        foreach ($questions as $question) {
            $total += $question->points;
            if ($answers[$question->id]['value'] === ($question->correct_answer['value'] ?? null)) {
                $earned += $question->points;
            }
        }
        $score = $total > 0 ? round($earned * 100 / $total, 2) : 0;
        $attempt = new QuizAttempt;
        $attempt->user_id = $studentId;
        $attempt->quiz_id = $quiz->id;
        $attempt->attempt_number = $attemptNumber;
        $attempt->answers = $data['answers'];
        $attempt->score = $score;
        $attempt->is_passed = $quiz->passing_score === null ? null : $score >= (float) $quiz->passing_score;
        $attempt->submitted_at = now();
        $attempt->save();

        return response()->json(['success' => true, 'data' => $attempt], 201);
    }

    public function attempts(Request $request, Course $course, Quiz $quiz)
    {
        $this->belongs($course, $quiz);
        $data = $request->validate(['page' => 'nullable|integer|min:1', 'per_page' => 'nullable|integer|min:1|max:100']);
        $query = $quiz->quizAttempts()->orderByDesc('submitted_at');
        $viewer = $request->user();
        if ($viewer instanceof Instructor) {
            abort_unless($viewer->id === $course->instructor_id, 403);
            $query->with('user:id,name');
        } elseif ($viewer instanceof User) {
            $query->where('user_id', $viewer->id);
        } else {
            abort(403);
        }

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

    private function enrolled(Request $request, Course $course): bool
    {
        return $request->user() instanceof User && $course->enrollments()->where('user_id', $request->user()->id)->exists();
    }
}
