<?php

namespace App\Http\Controllers\Api\Instructor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Instructor\QuestionRequest;
use App\Models\Course;
use App\Models\Question;
use App\Models\Quiz;
use App\Services\Instructor\Assessments;
use App\Services\Instructor\QuestionData;
use App\Services\Instructor\Sequence;
use App\Services\Instructor\Uploads;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

// Validate and edit questions only while their assessment is an unused draft.
class QuestionController extends Controller
{
    public function store(QuestionRequest $request, Course $course, Quiz $quiz, Uploads $uploads)
    {
        return response()->json($this->save($request, $quiz, new Question, $uploads), 201);
    }

    public function update(QuestionRequest $request, Course $course, Quiz $quiz, Question $question, Uploads $uploads)
    {
        return $this->save($request, $quiz, $question, $uploads);
    }

    private function save(QuestionRequest $request, Quiz $quiz, Question $question, Uploads $uploads): array
    {
        $fields = ['image_url' => $question->image_url, 'audio_url' => $question->audio_url];

        return $uploads->save($request->validated(), $fields, function ($data) use ($quiz, $question) {
            // Validate the complete question after merging a partial update.
            Assessments::editable($quiz);
            $question->forceFill($data);
            $question->sort_order ??= ($quiz->questions()->max('sort_order') ?? 0) + 1;
            $duplicate = $quiz->questions()->where('sort_order', $question->sort_order);
            if ($question->exists) {
                $duplicate->whereKeyNot($question->id);
            }
            abort_if($duplicate->exists(), 422, 'Question position already used.');
            $question->makeVisible('correct_answer');
            QuestionData::validate($question->toArray());
            $quiz->questions()->save($question);

            return ['success' => true, 'data' => $question];
        });
    }

    public function destroy(Course $course, Quiz $quiz, Question $question)
    {
        DB::transaction(function () use ($quiz, $question) {
            Assessments::editable($quiz);
            $question->delete();
        });

        return response()->noContent();
    }

    public function reorder(Request $request, Course $course, Quiz $quiz, Sequence $sequence)
    {
        $data = $request->validate(['ids' => 'required|array|list', 'ids.*' => 'integer|required|distinct']);
        DB::transaction(function () use ($sequence, $quiz, $data) {
            Assessments::editable($quiz);
            $sequence->reorder($quiz->questions(), $data['ids']);
        });

        return ['success' => true, 'data' => $quiz->questions()->orderBy('sort_order')->get()];
    }
}
