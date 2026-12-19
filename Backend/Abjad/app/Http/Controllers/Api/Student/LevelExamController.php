<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Http\Middleware\EnsureInstructorApproved;
use App\Models\Course;
use App\Models\Level;
use App\Models\Quiz;
use App\Models\QuizAttempt;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class LevelExamController extends Controller
{
    private function eligibility(User $student): array
    {
        $courses = Course::where('level_id', $student->level_id)->whereHas('lessons')
            ->where(fn ($query) => $query->where('status', 'published')
                ->orWhere(fn ($archived) => $archived->where('status', 'archived')
                    ->whereHas('enrollments', fn ($enrollments) => $enrollments->where('user_id', $student->id))))
            ->with('instructor.application')->get()
            ->filter(fn ($course) => EnsureInstructorApproved::allows($course->instructor));
        $completed = $student->enrollments()->whereIn('course_id', $courses->pluck('id'))
            ->where('status', 'completed')->count();
        $data = [
            'level' => $student->level,
            'required_courses' => $courses->count(),
            'completed_courses' => $completed,
            'eligible' => false,
            'reason' => 'courses',
            'exam' => null,
        ];
        // An empty catalog never grants eligibility or progression.
        if ($courses->isEmpty() || $completed !== $courses->count()) {
            return $data;
        }
        if (! EnrollmentController::eligible($student, $courses->first())) {
            return array_replace($data, ['reason' => 'subscription']);
        }
        $quizzes = Quiz::where('type', 'level')->where('level_id', $student->level_id)
            ->whereNull('course_id')->whereNull('lesson_id')->where('status', 'published')->get();
        if ($quizzes->count() !== 1) {
            return array_replace($data, ['reason' => 'unavailable']);
        }
        $quiz = $quizzes->first();
        $questions = $quiz->questions()->orderBy('sort_order')->get();
        if ($quiz->passing_score === null || $quiz->time_limit_minutes !== null || $questions->isEmpty()
            || $questions->contains(fn ($q) => ! in_array($q->question_type, ['mcq', 'true_false'], true))) {
            return array_replace($data, ['reason' => 'unavailable']);
        }
        $attempts = $quiz->quizAttempts()->where('user_id', $student->id);
        if ((clone $attempts)->where('is_passed', true)->exists()) {
            return array_replace($data, ['reason' => 'completed']);
        }
        if ($quiz->max_attempts && $attempts->count() >= $quiz->max_attempts) {
            return array_replace($data, ['reason' => 'attempt_limit']);
        }

        return array_replace($data, [
            'eligible' => true,
            'reason' => null,
            'exam' => [
                'id' => $quiz->id, 'title' => $quiz->title, 'passing_score' => $quiz->passing_score,
                // Explicitly whitelist student-visible fields.
                'questions' => $questions->map(fn ($q) => [
                    'id' => $q->id, 'question_text' => $q->question_text, 'question_type' => $q->question_type,
                    'options' => $q->question_type === 'true_false' ? ['true', 'false'] : $q->options,
                ]),
            ],
        ]);
    }

    public function show(Request $request)
    {
        return ['success' => true, 'data' => $this->eligibility($request->user())];
    }

    public function submit(Request $request)
    {
        $data = $request->validate([
            'quiz_id' => 'required|integer|min:1',
            'answers' => 'required|array',
            'answers.*' => 'array:question_id,value',
            'answers.*.question_id' => 'required|integer|distinct',
            'answers.*.value' => 'required|string|max:500',
        ]);

        return DB::transaction(function () use ($request, $data) {
            // Recheck eligibility and the exact exam after acquiring locks.
            $student = User::lockForUpdate()->findOrFail($request->user()->id);
            $quiz = Quiz::lockForUpdate()->findOrFail($data['quiz_id']);
            $eligibility = $this->eligibility($student);
            abort_unless($eligibility['eligible'] && $eligibility['exam']['id'] === $quiz->id, 403, 'Level exam is not eligible.');
            $questions = $quiz->questions()->get();
            $answers = collect($data['answers'])->keyBy('question_id');
            if ($questions->count() !== $answers->count() || $questions->contains(fn ($q) => ! $answers->has($q->id))) {
                throw ValidationException::withMessages(['answers' => 'Answer every question exactly once.']);
            }
            $earned = 0;
            foreach ($questions as $question) {
                $value = $answers[$question->id]['value'];
                $options = $question->question_type === 'true_false' ? ['true', 'false'] : $question->options;
                if (! is_array($options) || ! in_array($value, $options, true)) {
                    throw ValidationException::withMessages(['answers' => 'Choose a valid answer.']);
                }
                if ($value === ($question->correct_answer['value'] ?? null)) {
                    $earned += $question->points;
                }
            }
            $total = $questions->sum('points');
            abort_unless($total > 0, 409);
            $attempt = new QuizAttempt;
            $attempt->user_id = $student->id;
            $attempt->attempt_number = $quiz->quizAttempts()->where('user_id', $student->id)->max('attempt_number') + 1;
            $attempt->answers = $data['answers'];
            $attempt->score = round($earned * 100 / $total, 2);
            $attempt->is_passed = $attempt->score >= (float) $quiz->passing_score;
            $attempt->submitted_at = now();
            $quiz->quizAttempts()->save($attempt);
            if ($attempt->is_passed) {
                $next = Level::where('sort_order', '>', $student->level->sort_order)->orderBy('sort_order')->first();
                if ($next) {
                    $student->level_id = $next->id;
                    $student->save();
                }
            }

            return response()->json(['success' => true, 'data' => [
                'score' => $attempt->score, 'is_passed' => $attempt->is_passed, 'level' => $student->fresh()->level,
            ]], 201);
        });
    }
}
