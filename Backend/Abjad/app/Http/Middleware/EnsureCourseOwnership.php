<?php

namespace App\Http\Middleware;

use App\Services\Instructor\Assessments;
use Illuminate\Http\Request;

class EnsureCourseOwnership
{
    public function handle(Request $request, \Closure $next)
    {
        // Route binding finds each model independently. Verify the entire chain.
        $course = $request->route('course');
        abort_unless($course->instructor_id === $request->user()->id, 403);
        $lesson = $request->route('lesson');
        $quiz = $request->route('quiz');
        $question = $request->route('question');
        if ($lesson) {
            abort_unless($lesson->course_id === $course->id, 404);
        }
        if ($quiz) {
            abort_unless(Assessments::forCourse($course)->whereKey($quiz->id)->exists(), 404);
        }
        if ($question) {
            abort_unless($question->quiz_id === $quiz->id, 404);
        }

        return $next($request);
    }
}
