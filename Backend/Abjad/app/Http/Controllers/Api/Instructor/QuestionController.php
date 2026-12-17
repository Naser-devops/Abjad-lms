<?php

namespace App\Http\Controllers\Api\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Question;
use App\Models\Quiz;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class QuestionController extends Controller
{
    public function store(Request $request, Course $course, Quiz $quiz)
    {
        $this->check($request, $course, $quiz);
        if ($quiz->status !== 'draft' || $quiz->quizAttempts()->exists()) {
            return response()->json(['success' => false, 'message' => 'Only an unused draft quiz can be edited.'], 409);
        }
        $data = $request->validate($this->rules($quiz));
        $this->validateAnswer($data['question_type'], $data['options'] ?? null, $data['correct_answer']['value']);
        $question = new Question($data);
        $question->quiz_id = $quiz->id;
        $question->correct_answer = $data['correct_answer'];
        $question->points = $data['points'] ?? 1;
        $question->save();

        return response()->json(['success' => true, 'data' => $question->makeVisible('correct_answer')], 201);
    }

    public function update(Request $request, Course $course, Quiz $quiz, Question $question)
    {
        $this->check($request, $course, $quiz);
        abort_unless($question->quiz_id === $quiz->id, 404);
        if ($quiz->status !== 'draft' || $quiz->quizAttempts()->exists()) {
            return response()->json(['success' => false, 'message' => 'Only an unused draft quiz can be edited.'], 409);
        }
        $data = $request->validate($this->rules($quiz, $question));
        $this->validateAnswer(
            $data['question_type'] ?? $question->question_type,
            $data['options'] ?? $question->options,
            $data['correct_answer']['value'] ?? $question->correct_answer['value'] ?? null
        );
        $question->fill($data);
        if (isset($data['correct_answer'])) {
            $question->correct_answer = $data['correct_answer'];
        }
        if (isset($data['points'])) {
            $question->points = $data['points'];
        }
        $question->save();

        return response()->json(['success' => true, 'data' => $question->makeVisible('correct_answer')]);
    }

    public function destroy(Request $request, Course $course, Quiz $quiz, Question $question)
    {
        $this->check($request, $course, $quiz);
        abort_unless($question->quiz_id === $quiz->id, 404);
        if ($quiz->status !== 'draft' || $quiz->quizAttempts()->exists()) {
            return response()->json(['success' => false, 'message' => 'Only an unused draft quiz can be edited.'], 409);
        }
        $question->delete();

        return response()->noContent();
    }

    private function check(Request $request, Course $course, Quiz $quiz): void
    {
        abort_unless($request->user()->id === $course->instructor_id, 403);
        abort_unless($quiz->course_id === $course->id && $quiz->type === 'course', 404);
    }

    private function rules(Quiz $quiz, ?Question $question = null): array
    {
        $prefix = $question ? 'sometimes|' : '';

        return [
            'question_text' => $prefix.'required|string',
            'question_type' => $prefix.'required|in:mcq,true_false',
            'options' => 'nullable|array',
            'options.*' => 'string|max:500|distinct',
            'correct_answer' => $prefix.'required|array',
            'correct_answer.value' => $prefix.'required|string|max:500',
            'image_url' => 'nullable|string|max:500',
            'audio_url' => 'nullable|string|max:500',
            'explanation' => 'nullable|string',
            'points' => 'sometimes|integer|min:1',
            'sort_order' => [$question ? 'sometimes' : 'required', 'integer', 'min:0', Rule::unique('questions')->where('quiz_id', $quiz->id)->ignore($question?->id)],
        ];
    }

    private function validateAnswer(string $type, ?array $options, ?string $answer): void
    {
        if ($answer === null) {
            throw ValidationException::withMessages(['correct_answer.value' => 'A correct answer is required.']);
        }
        if ($type === 'mcq' && (! $options || count($options) < 2 || ! in_array($answer, $options, true))) {
            throw ValidationException::withMessages(['correct_answer.value' => 'The correct answer must be one of at least two options.']);
        }

        if ($type === 'true_false' && ! in_array($answer, ['true', 'false'], true)) {
            throw ValidationException::withMessages(['correct_answer.value' => 'The answer must be true or false.']);
        }

        if ($type === 'true_false' && $options !== null && ($options !== ['true', 'false'] && $options !== ['false', 'true'])) {
            throw ValidationException::withMessages(['options' => 'True/false options must be true and false.']);
        }
    }
}
