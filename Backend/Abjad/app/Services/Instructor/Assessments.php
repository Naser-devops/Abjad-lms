<?php

namespace App\Services\Instructor;

use App\Models\Course;
use App\Models\Quiz;
use Illuminate\Database\Eloquent\Builder;

class Assessments
{
    public static function forCourse(Course $course): Builder
    {
        return Quiz::whereNull('level_id')->where(function ($targets) use ($course) {
            $targets->where(fn ($q) => $q->where('type', 'course')->whereNull('lesson_id')->where('course_id', $course->id))
                ->orWhere(fn ($q) => $q->whereIn('type', ['lesson', 'exercise'])->whereNull('course_id')
                    ->whereIn('lesson_id', $course->lessons()->reorder()->select('id')));
        });
    }

    public static function editable(Quiz $quiz, bool $draftOnly = true): Quiz
    {
        $locked = Quiz::lockForUpdate()->findOrFail($quiz->id);
        abort_if($locked->quizAttempts()->exists(), 409, 'Quiz already has attempts.');
        abort_if($draftOnly && $locked->status !== 'draft', 409, 'Only drafts can be edited.');

        return $locked;
    }

    public static function checkPublication(Quiz $quiz): void
    {
        $required = match ($quiz->type) {
            'course' => 10,
            'lesson' => 5,
            'exercise' => null,
            default => abort(404),
        };
        $questions = $quiz->questions()->get();
        abort_if($questions->isEmpty(), 409, 'Add questions first.');
        if ($required !== null && $questions->count() !== $required) {
            abort(409, "Exactly $required questions required.");
        }
        // Student grading only accepts two answer formats.
        foreach ($questions as $question) {
            abort_unless(in_array($question->question_type, ['mcq', 'true_false'], true), 409, 'Unsupported automatic grading type.');
            QuestionData::validate($question->makeVisible('correct_answer')->toArray());
        }
    }
}
