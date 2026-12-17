<?php

namespace App\Http\Controllers\Api\Instructor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Instructor\AIRequest;
use App\Models\Course;
use App\Models\Question;
use App\Models\Quiz;
use App\Services\Instructor\Analytics;
use App\Services\Instructor\Assessments;
use App\Services\Instructor\Gemini;
use App\Services\Instructor\QuestionData;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

// Preview generated content and save only confirmed questions to an owned draft.
class AIController extends Controller
{
    public function preview(AIRequest $request, Gemini $gemini)
    {
        $data = $request->validated();
        $course = $request->user()->courses()->findOrFail($data['course_id']);
        $context = ['course' => $course->title];
        if (isset($data['lesson_id'])) {
            $context['lesson'] = $course->lessons()->findOrFail($data['lesson_id'])->title;
        }
        $task = $data['task'];
        $analytics = new Analytics($request->user(), ['course_id' => $course->id]);
        $questions = in_array($task, ['quiz', 'exercise'], true);
        if ($questions) {
            $context['content'] = $data['content'];
            $context['count'] = $data['count'] ?? (isset($data['lesson_id']) ? 5 : 10);
        } elseif ($task === 'course-insights') {
            $context['performance'] = $analytics->performance()->first()->only(['enrolled', 'completed', 'completion_rate', 'watch_seconds']);
        } else {
            $student = $analytics->students()->findOrFail($data['student_id']);
            $context['performance'] = $student->only(['average_score', 'watch_seconds', 'completed_lessons', 'lesson_count']);
        }
        // Only send lesson content or scoped metrics, without student identifiers.
        $result = $gemini->generate($task, $context, $questions);
        try {
            if ($questions) {
                $preview = ['questions' => $this->questions($result, $context['count'])];
            } else {
                $preview = Validator::make($result, ['text' => 'required|string|max:10000'])->validate();
            }
        } catch (ValidationException) {
            abort(502, 'Invalid Gemini content. Please retry.');
        }

        return ['success' => true, 'data' => $preview];
    }

    private function questions(array $data, int $count): array
    {
        Validator::make($data, [
            'questions' => "required|array|list|size:$count",
            'questions.*' => 'array',
            'questions.*.question_type' => 'required|in:mcq,true_false'])->validate();

        return array_map(fn ($item) => QuestionData::validate($item), $data['questions']);
    }

    public function confirm(Request $request, Course $course, Quiz $quiz)
    {
        $request->validate(['confirmed' => 'required|accepted', 'questions' => 'required|array|list|min:1|max:20']);
        $items = $this->questions($request->all(), count($request->questions));
        // Revalidate the edited preview and append only to an unused draft.
        DB::transaction(function () use ($quiz, $items) {
            $locked = Assessments::editable($quiz);
            $position = $quiz->questions()->max('sort_order') ?? 0;
            foreach ($items as $item) {
                $question = new Question;
                $question->forceFill($item);
                $question->sort_order = ++$position;
                $locked->questions()->save($question);
            }
            $locked->is_ai_generated = true;
            $locked->save();
        });

        return response()->json(['success' => true, 'data' => ['added' => count($items)]], 201);
    }
}
