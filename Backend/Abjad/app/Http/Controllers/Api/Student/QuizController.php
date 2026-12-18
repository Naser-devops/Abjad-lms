<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Quiz;
use App\Models\QuizAttempt;
use App\Services\Instructor\Assessments;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class QuizController extends Controller
{
    public function index(Request $request, Course $course)
    {
        $data = $request->validate([
            'search' => 'nullable|string|max:200',
            'status' => 'nullable|in:draft,published',
            'sort_by' => 'nullable|in:id,title,created_at',
            'sort_dir' => 'nullable|in:asc,desc',
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|min:1|max:100',
        ]);
        abort_unless(EnrollmentController::canStudy($request->user(), $course), 403);
        $query = Assessments::forCourse($course)->where('status', 'published')
            ->select('id', 'course_id', 'lesson_id', 'title', 'type', 'status', 'max_attempts', 'time_limit_minutes', 'created_at');
        if (! empty($data['search'])) {
            $query->where('title', 'like', '%'.$data['search'].'%');
        }
        $query->withCount('questions');
        $query->orderBy($data['sort_by'] ?? 'created_at', $data['sort_dir'] ?? 'desc')->orderBy('id');

        return response()->json(['success' => true, 'data' => $query
            ->paginate($data['per_page'] ?? 10)->withQueryString()]);
    }

    public function show(Request $request, Course $course, Quiz $quiz)
    {
        $this->authorizeQuiz($request, $course, $quiz);

        return $this->quizResponse($quiz);
    }

    // Serialize starts and submissions with the same quiz lock. Resuming a live
    // attempt does not grant extra time, including across tabs or page reloads.
    public function start(Request $request, Course $course, Quiz $quiz)
    {
        return DB::transaction(function () use ($request, $course, $quiz) {
            $locked = Quiz::lockForUpdate()->findOrFail($quiz->id);
            $this->authorizeQuiz($request, $course, $locked);
            if (! $locked->time_limit_minutes) {
                return $this->quizResponse($locked);
            }

            $studentId = $request->user()->id;
            $last = $locked->quizAttempts()->where('user_id', $studentId)->latest('attempt_number')->first();
            if ($last && ! $last->submitted_at && $this->remaining($locked, $last) > 0) {
                return $this->quizResponse($locked, $last);
            }
            $number = ($last?->attempt_number ?? 0) + 1;
            if ($locked->max_attempts && $number > $locked->max_attempts) {
                return response()->json(['success' => false, 'message' => 'Attempt limit reached.'], 409);
            }
            abort_unless($locked->questions()->exists(), 409, 'Quiz has no questions.');
            $attempt = new QuizAttempt;
            $attempt->user_id = $studentId;
            $attempt->attempt_number = $number;
            $attempt->started_at = now();
            $locked->quizAttempts()->save($attempt);

            return $this->quizResponse($locked, $attempt);
        });
    }

    private function remaining(Quiz $quiz, QuizAttempt $attempt): int
    {
        return max(0, $attempt->started_at->timestamp + (int) $quiz->time_limit_minutes * 60 - now()->timestamp);
    }

    private function quizResponse(Quiz $quiz, ?QuizAttempt $attempt = null)
    {
        // A timed preview exposes only metadata until the student explicitly starts.
        $questions = $quiz->time_limit_minutes && ! $attempt ? null : $quiz->questions()
            ->select('id', 'quiz_id', 'question_text', 'question_type', 'options', 'image_url', 'audio_url', 'sort_order')
            ->orderBy('sort_order')
            ->get();

        return response()->json(['success' => true, 'data' => [
            'id' => $quiz->id,
            'title' => $quiz->title,
            'type' => $quiz->type,
            'course_id' => $quiz->course_id,
            'lesson_id' => $quiz->lesson_id,
            'max_attempts' => $quiz->max_attempts,
            'time_limit_minutes' => $quiz->time_limit_minutes,
            'questions_count' => $questions?->count() ?? $quiz->questions()->count(),
            'questions' => $questions ?? [],
            'attempt_id' => $attempt?->id,
            'seconds_remaining' => $attempt ? $this->remaining($quiz, $attempt) : null,
        ]]);
    }

    public function submit(Request $request, Course $course, Quiz $quiz)
    {
        $data = $request->validate([
            'attempt_id' => 'sometimes|integer|min:1',
            'answers' => 'required|array',
            'answers.*' => 'array:question_id,value',
            'answers.*.question_id' => 'required|integer|distinct',
            'answers.*.value' => 'required|string|max:500',
        ]);

        // Serialize attempt numbering with edits to the same assessment.
        return DB::transaction(function () use ($request, $course, $quiz, $data) {
            $locked = Quiz::lockForUpdate()->findOrFail($quiz->id);
            $this->authorizeQuiz($request, $course, $locked);

            $attempt = null;
            if ($locked->time_limit_minutes) {
                $attempt = $locked->quizAttempts()->where('user_id', $request->user()->id)
                    ->whereNull('submitted_at')->whereKey($data['attempt_id'] ?? 0)->first();
                if (! $attempt || $this->remaining($locked, $attempt) === 0) {
                    return response()->json(['success' => false, 'message' => 'No active timed attempt.'], 409);
                }
            }

            return $this->grade($locked, $request->user()->id, $data['answers'], $attempt);
        });
    }

    private function grade(Quiz $quiz, int $studentId, array $submitted, ?QuizAttempt $attempt)
    {
        $questions = $quiz->questions()->orderBy('sort_order')->get();
        if ($questions->isEmpty() || $questions->contains(fn ($q) => ! in_array($q->question_type, ['mcq', 'true_false'], true))) {
            return response()->json(['success' => false, 'message' => 'This quiz contains unsupported automatic grading types.'], 409);
        }
        $answers = collect($submitted)->keyBy('question_id');
        if ($answers->count() !== $questions->count() || $questions->contains(fn ($q) => ! $answers->has($q->id))) {
            return response()->json(['success' => false, 'message' => 'Answer every question exactly once.'], 422);
        }
        $attemptNumber = $attempt?->attempt_number
            ?? ($quiz->quizAttempts()->where('user_id', $studentId)->max('attempt_number') + 1);
        if ($quiz->max_attempts && $attemptNumber > $quiz->max_attempts) {
            return response()->json(['success' => false, 'message' => 'Attempt limit reached.'], 409);
        }
        $earned = 0;
        $total = 0;
        foreach ($questions as $question) {
            $options = $question->question_type === 'true_false' ? ['true', 'false'] : $question->options;
            if (! is_array($options) || ! in_array($answers[$question->id]['value'], $options, true)) {
                return response()->json(['success' => false, 'message' => 'Choose a valid option for each question.'], 422);
            }
            $total += $question->points;
            if ($answers[$question->id]['value'] === ($question->correct_answer['value'] ?? null)) {
                $earned += $question->points;
            }
        }
        $score = $total > 0 ? round($earned * 100 / $total, 2) : 0;
        $attempt ??= new QuizAttempt;
        $attempt->user_id = $studentId;
        $attempt->quiz_id = $quiz->id;
        $attempt->attempt_number = $attemptNumber;
        $attempt->answers = $submitted;
        $attempt->score = $score;
        $attempt->is_passed = $quiz->passing_score === null ? null : $score >= (float) $quiz->passing_score;
        $attempt->submitted_at = now();
        $attempt->save();

        return response()->json(['success' => true, 'data' => $attempt], 201);
    }

    public function attempts(Request $request, Course $course, Quiz $quiz)
    {
        $this->authorizeQuiz($request, $course, $quiz);
        $data = $request->validate([
            'page' => 'nullable|integer|min:1',
            'per_page' => 'nullable|integer|min:1|max:100',
        ]);
        $query = $quiz->quizAttempts()->where('user_id', $request->user()->id)->orderByDesc('attempt_number');
        if ($quiz->time_limit_minutes) {
            // Expired attempts count toward the limit but never receive a fabricated score.
            $query->where(fn ($q) => $q->whereNotNull('submitted_at')
                ->orWhere('started_at', '<=', now()->subMinutes((int) $quiz->time_limit_minutes)));
        }

        return response()->json(['success' => true, 'data' => $query
            ->paginate($data['per_page'] ?? 10)->withQueryString()]);
    }

    private function authorizeQuiz(Request $request, Course $course, Quiz $quiz): void
    {
        // Exclude placement and level tests, even when a client guesses their IDs.
        abort_unless(Assessments::forCourse($course)->whereKey($quiz->id)->exists(), 404);
        abort_unless($quiz->status === 'published', 403);
        abort_unless(EnrollmentController::canStudy($request->user(), $course, $quiz->lesson), 403);
    }
}
