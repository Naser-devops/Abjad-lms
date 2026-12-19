<?php

namespace App\Http\Controllers\Api\Instructor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Instructor\QuizRequest;
use App\Http\Requests\Instructor\GradeAdjustmentRequest;
use App\Models\Course;
use App\Models\Quiz;
use App\Services\Instructor\Assessments;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

// Manage course exams, lesson quizzes and exercises, excluding platform tests.
class QuizController extends Controller
{
    public function index(Request $request, Course $course)
    {
        $data = $request->validate([
            'search' => 'string|max:200',
            'status' => 'in:draft,published',
            'sort_by' => 'in:id,title,created_at',
            'sort_dir' => 'in:asc,desc',
            'page' => 'integer|min:1',
            'per_page' => 'integer|between:1,100',
        ]);
        $query = Assessments::forCourse($course)->withCount('questions');
        if (isset($data['search'])) {
            $query->where('title', 'like', '%'.$data['search'].'%');
        }
        if (isset($data['status'])) {
            $query->where('status', $data['status']);
        }

        return [
            'success' => true,
            'data' => $query->orderBy($data['sort_by'] ?? 'created_at', $data['sort_dir'] ?? 'desc')->paginate($data['per_page'] ?? 10),
        ];
    }

    public function show(Course $course, Quiz $quiz)
    {
        $quiz->load(['questions' => fn ($q) => $q->orderBy('sort_order')]);
        // Only the owner receives answer keys. Student endpoints select safe fields.
        $quiz->questions->each->makeVisible('correct_answer');

        return ['success' => true, 'data' => $quiz];
    }

    public function store(QuizRequest $request, Course $course)
    {
        return DB::transaction(function () use ($request, $course) {
            $locked = Course::lockForUpdate()->findOrFail($course->id);
            $quiz = new Quiz;
            $quiz->forceFill($request->validated());
            $quiz->type = $quiz->type ?? 'course';
            $quiz->course_id = $quiz->type === 'course' ? $locked->id : null;
            if ($quiz->type !== 'exercise') {
                $existing = Assessments::forCourse($locked)->where('type', $quiz->type);
                if ($quiz->type === 'lesson') {
                    $locked->lessons()->findOrFail($quiz->lesson_id);
                    $existing->where('lesson_id', $quiz->lesson_id);
                }
                abort_if($existing->exists(), 409, 'An exam already exists for this target.');
                $quiz->passing_score = 80;
                $quiz->max_attempts = null;
                $quiz->time_limit_minutes = null;
            }
            $quiz->status = 'draft';
            $quiz->save();

            return response()->json(['success' => true, 'data' => $quiz->refresh()], 201);
        });
    }

    public function update(QuizRequest $request, Course $course, Quiz $quiz)
    {
        return DB::transaction(function () use ($request, $quiz) {
            $locked = Assessments::editable($quiz, false);
            $locked->forceFill($request->validated());
            if (in_array($locked->type, ['lesson', 'course'], true)) {
                $locked->passing_score = 80;
                $locked->max_attempts = null;
                $locked->time_limit_minutes = null;
            }
            if ($locked->status === 'published') {
                Assessments::checkPublication($locked);
            }
            $locked->save();

            return ['success' => true, 'data' => $locked];
        });
    }

    public function destroy(Course $course, Quiz $quiz)
    {
        DB::transaction(fn () => Assessments::editable($quiz, false)->delete());

        return response()->noContent();
    }

    public function attempts(Request $request, Course $course, Quiz $quiz)
    {
        $data = $request->validate([
            'page' => 'integer|min:1',
            'per_page' => 'integer|between:1,100',
            'student_id' => 'integer',
        ]);
        $query = $quiz->quizAttempts()->whereNotNull('submitted_at')->with('user:id,name')->latest('submitted_at');
        if (isset($data['student_id'])) {
            $query->where('user_id', $data['student_id']);
        }

        return ['success' => true, 'data' => $query->paginate($data['per_page'] ?? 10)];
    }

    public function attempt(Course $course, Quiz $quiz, string $attempt)
    {
        abort_unless(ctype_digit($attempt), 404);

        return ['success' => true, 'data' => $quiz->quizAttempts()->whereNotNull('submitted_at')->with('user:id,name')->findOrFail($attempt)];
    }

    public function adjustGrade(GradeAdjustmentRequest $request, Course $course, Quiz $quiz, int $attempt)
    {
        abort_unless(in_array($quiz->type, ['lesson', 'course'], true), 403);
        abort_unless(Schema::hasTable('quiz_attempt_grade_changes'), 503, 'Grade history storage is not available.');

        return DB::transaction(function () use ($request, $course, $quiz, $attempt) {
            Course::lockForUpdate()->findOrFail($course->id);
            $locked = Quiz::lockForUpdate()->findOrFail($quiz->id);
            $record = $locked->quizAttempts()->whereNotNull('submitted_at')->lockForUpdate()->findOrFail($attempt);
            abort_unless($course->enrollments()->where('user_id', $record->user_id)->exists(), 403);
            $data = $request->validated();
            $score = round((float) $data['score'], 2);
            $passed = $locked->passing_score === null ? null : $score >= (float) $locked->passing_score;
            // Keep the submitted answers and the complete grade adjustment history.
            DB::table('quiz_attempt_grade_changes')->insert([
                'quiz_attempt_id' => $record->id,
                'instructor_id' => $request->user()->id,
                'previous_score' => $record->score,
                'new_score' => $score,
                'previous_is_passed' => $record->is_passed,
                'new_is_passed' => $passed,
                'reason' => $data['reason'],
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            $record->score = $score;
            $record->is_passed = $passed;
            $record->save();

            return ['success' => true, 'data' => $record->load('user:id,name')];
        });
    }
}
