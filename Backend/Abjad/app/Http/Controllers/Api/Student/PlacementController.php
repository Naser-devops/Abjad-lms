<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Level;
use App\Models\Quiz;
use App\Models\QuizAttempt;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PlacementController extends Controller
{
    public function show(Request $request)
    {
        $variant = $request->validate(['variant' => 'sometimes|in:standard,without_audio'])['variant'] ?? 'standard';
        if (Quiz::where('type', 'placement')->where('status', 'published')->count() !== 1) {
            return response()->json(['success' => false, 'message' => 'Exactly one published placement test is required.'], 503);
        }
        $quiz = Quiz::where('type', 'placement')->where('status', 'published')->first();
        if (! $quiz || $quiz->questions()->count() !== 15) {
            return response()->json(['success' => false, 'message' => 'A published 15-question placement test is not available.'], 503);
        }
        $questions = $quiz->questions()->select('id', 'quiz_id', 'question_text', 'question_type', 'options', 'image_url', 'audio_url', 'sort_order')->orderBy('sort_order')->get();

        $questions = $this->questionsFor($questions, $variant);

        return response()->json(['success' => true, 'data' => [
            'id' => $quiz->id,
            'variant' => $variant,
            'title' => $quiz->title,
            'type' => $quiz->type,
            'time_limit_minutes' => $quiz->time_limit_minutes,
            'questions' => $questions,
        ]]);
    }

    public function result(Request $request)
    {
        $student = $request->user();
        $attempt = $student->quizAttempts()->whereHas('quiz', fn ($q) => $q->where('type', 'placement'))->latest('submitted_at')->first();

        return response()->json(['success' => true, 'data' => [
            'attempt' => $attempt,
            'level' => $student->level,
            'recommended_courses' => Course::where('status', 'published')->where('level_id', $student->level_id)->latest()->limit(5)->get(),
            'classification_pending' => false,
        ]]);
    }

    public function submit(Request $request)
    {
        $data = $request->validate(['variant' => 'sometimes|in:standard,without_audio', 'answers' => 'required|array|min:1|max:15', 'answers.*.question_id' => 'required|integer|distinct', 'answers.*.value' => 'required|string|max:500']);
        $quiz = Quiz::where('type', 'placement')->where('status', 'published')->first();
        if (! $quiz || Quiz::where('type', 'placement')->where('status', 'published')->count() !== 1) {
            return response()->json(['success' => false, 'message' => 'Placement test is unavailable.'], 503);
        }
        $questions = $quiz->questions()->get();
        if ($questions->count() !== 15 || $questions->contains(fn ($q) => ! in_array($q->question_type, ['mcq', 'true_false'], true))) {
            return response()->json(['success' => false, 'message' => 'Placement test is not ready for automatic grading.'], 503);
        }
        $variant = $data['variant'] ?? 'standard';
        $questions = $this->questionsFor($questions, $variant);
        $answers = collect($data['answers'])->keyBy('question_id');
        if ($answers->count() !== $questions->count() || $questions->contains(fn ($q) => ! $answers->has($q->id))) {
            return response()->json(['success' => false, 'message' => 'Answer each question in this version exactly once.'], 422);
        }
        $correctCount = 0;
        foreach ($questions as $question) {
            $answer = $answers[$question->id]['value'];
            $validOptions = $question->question_type === 'true_false' ? ['true', 'false'] : $question->options;
            if (! is_array($validOptions) || ! in_array($answer, $validOptions, true)) {
                return response()->json(['success' => false, 'message' => 'Each answer must match a question option.'], 422);
            }
            if ($answer === ($question->correct_answer['value'] ?? null)) {
                $correctCount++;
            }
        }
        $scaledCorrect = 15 * $correctCount / $questions->count();
        $levelName = $scaledCorrect <= 5 ? 'Beginner' : ($scaledCorrect <= 10 ? 'Intermediate' : 'Advanced');
        $level = Level::where('name', $levelName)->first();
        if (! $level) {
            return response()->json(['success' => false, 'message' => 'The '.$levelName.' level must be created before placement.'], 409);
        }
        $studentId = $request->user()->id;
        $result = DB::transaction(function () use ($quiz, $questions, $answers, $data, $studentId, $level, $variant) {
            $student = User::whereKey($studentId)->lockForUpdate()->firstOrFail();
            if ($student->placement_test_taken) {
                return null;
            }
            $total = $questions->sum('points');
            $earned = $questions->sum(fn ($q) => $answers[$q->id]['value'] === ($q->correct_answer['value'] ?? null) ? $q->points : 0);
            $attempt = new QuizAttempt;
            $attempt->user_id = $studentId;
            $attempt->quiz_id = $quiz->id;
            $attempt->attempt_number = 1;
            $attempt->assessment_variant = $variant;
            $attempt->answers = $data['answers'];
            $attempt->score = $total > 0 ? round($earned * 100 / $total, 2) : 0;
            $attempt->submitted_at = now();
            $attempt->save();
            $student->placement_test_taken = true;
            $student->level_id = $level->id;
            $student->save();

            return $attempt;
        });
        if (! $result) {
            return response()->json(['success' => false, 'message' => 'Placement test already submitted.'], 409);
        }

        return response()->json(['success' => true, 'data' => [
            'attempt' => $result,
            'level' => $level,
            'correct_answers_count' => $correctCount,
            'recommended_courses' => Course::where('status', 'published')->where('level_id', $level->id)->latest()->limit(5)->get(),
            'classification_pending' => false,
        ]], 201);
    }

    private function questionsFor(\Illuminate\Support\Collection $questions, string $variant)
    {
        if ($variant === 'standard') {
            return $questions;
        }

        $accessible = $questions->filter(fn ($question) => blank($question->audio_url))->values();
        abort_if($accessible->isEmpty(), 503, 'The version without audio is not available.');

        return $accessible;
    }
}
