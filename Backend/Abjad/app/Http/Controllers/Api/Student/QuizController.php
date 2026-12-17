<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Quiz;
use App\Models\QuizAttempt;
use App\Models\User;
use Illuminate\Http\Request;

class QuizController extends Controller
{
    public function index(Request $request, Course $course)
    {
        $data = $request->validate(['search' => 'nullable|string|max:200', 'status' => 'nullable|in:draft,published', 'sort_by' => 'nullable|in:id,title,created_at', 'sort_dir' => 'nullable|in:asc,desc', 'page' => 'nullable|integer|min:1', 'per_page' => 'nullable|integer|min:1|max:100']);
        abort_unless($this->enrolled($request, $course), 403);
        $query = $course->quizzes()->where('type', 'course')->where('status', 'published')
            ->select('id', 'course_id', 'title', 'type', 'status', 'max_attempts', 'time_limit_minutes', 'created_at');
        if (! empty($data['search'])) {
            $query->where('title', 'like', '%'.$data['search'].'%');
        }
        $query->withCount('questions');
        $query->orderBy($data['sort_by'] ?? 'created_at', $data['sort_dir'] ?? 'desc')->orderBy('id');

        return response()->json(['success' => true, 'data' => $query->paginate($data['per_page'] ?? 10)->withQueryString()]);
    }

    public function show(Request $request, Course $course, Quiz $quiz)
    {
        $this->belongs($course, $quiz);
        if ($quiz->status !== 'published' || ! $this->enrolled($request, $course)) {
            abort(403);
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
        $query = $quiz->quizAttempts()->where('user_id', $request->user()->id)->orderByDesc('submitted_at');

        return response()->json(['success' => true, 'data' => $query->paginate($data['per_page'] ?? 10)->withQueryString()]);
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
