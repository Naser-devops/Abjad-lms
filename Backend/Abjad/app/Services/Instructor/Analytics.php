<?php

namespace App\Services\Instructor;

use App\Models\Enrollment;
use App\Models\Instructor;
use App\Models\Quiz;
use App\Models\QuizAttempt;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class Analytics
{
    public function __construct(private Instructor $owner, private array $filters = []) {}

    public function courses()
    {
        $query = $this->owner->courses();
        if (isset($this->filters['course_id'])) {
            $query->whereKey($this->filters['course_id']);
        }

        return $query;
    }

    private function range($query, string $column)
    {
        if (isset($this->filters['date_from'])) {
            $query->whereDate($column, '>=', $this->filters['date_from']);
        }
        if (isset($this->filters['date_to'])) {
            $query->whereDate($column, '<=', $this->filters['date_to']);
        }

        return $query;
    }

    public function enrollments()
    {
        return $this->range(Enrollment::whereIn('enrollments.course_id', $this->courses()
            ->select('id')), 'enrolled_at');
    }

    public function quizzes()
    {
        // Course exams belong directly to courses. Exercises and lesson quizzes use lessons.
        $courses = $this->courses()->select('id');

        return Quiz::whereNull('level_id')->where(function ($query) use ($courses) {
            $query->where(fn ($exam) => $exam->where('type', 'course')->whereNull('lesson_id')
                ->whereIn('course_id', $courses))
                ->orWhere(fn ($quiz) => $quiz->whereIn('type', ['lesson', 'exercise'])->whereNull('course_id')
                    ->whereHas('lesson', fn ($lesson) => $lesson->whereIn('course_id', $courses)));
        });
    }

    public function attempts()
    {
        $attempts = QuizAttempt::whereIn('quiz_id', $this->quizzes()->select('id'))
            ->whereNotNull('submitted_at');

        return $this->range($attempts, 'submitted_at');
    }

    // Watch time is cumulative for enrollments in the selected cohort.
    public function progress()
    {
        return DB::table('progress')
            ->join('enrollments', 'enrollments.id', '=', 'progress.enrollment_id')
            ->join('lessons', 'lessons.id', '=', 'progress.lesson_id')
            ->whereColumn('lessons.course_id', 'enrollments.course_id')
            ->whereIn('progress.enrollment_id', $this->enrollments()->select('id'));
    }

    public function students()
    {
        $query = User::whereIn('users.id', $this->enrollments()->select('user_id'))->select('users.id', 'users.name');
        if (isset($this->filters['search'])) {
            $query->where('users.name', 'like', '%'.$this->filters['search'].'%');
        }

        // Aggregate within this instructor's courses, without loading private student fields.
        return $query->withCasts(['average_score' => 'float', 'watch_seconds' => 'integer'])->addSelect([
            'average_score' => $this->attempts()
                ->whereColumn('quiz_attempts.user_id', 'users.id')
                ->selectRaw('avg(score)'),
            'watch_seconds' => $this->progress()
                ->whereColumn('enrollments.user_id', 'users.id')
                ->selectRaw('coalesce(sum(watched_seconds),0)'),
            'completed_lessons' => $this->progress()
                ->whereColumn('enrollments.user_id', 'users.id')
                ->where('is_completed', true)
                ->selectRaw('count(*)'),
            'lesson_count' => $this->enrollments()
                ->join('lessons', 'lessons.course_id', '=', 'enrollments.course_id')
                ->whereColumn('enrollments.user_id', 'users.id')
                ->selectRaw('count(*)'),
        ]);
    }

    public function performance()
    {
        return $this->courses()->select('courses.id', 'title')->withCasts(['watch_seconds' => 'integer'])->addSelect([
            'enrolled' => $this->enrollments()->whereColumn('course_id', 'courses.id')->selectRaw('count(*)'),
            'completed' => $this->enrollments()
                ->whereColumn('course_id', 'courses.id')
                ->where('status', 'completed')
                ->selectRaw('count(*)'),
            'watch_seconds' => $this->progress()
                ->whereColumn('lessons.course_id', 'courses.id')
                ->selectRaw('coalesce(sum(watched_seconds),0)'),
        ])->get()->each(function ($course) {
            $course->completion_rate = self::rate($course->completed, $course->enrolled);
        });
    }

    public static function rate(int $part, int $total): float
    {
        return $total ? round(100 * $part / $total, 2) : 0;
    }

    public function summary(): array
    {
        $courses = $this->performance();
        // Attempts without a pass threshold do not count as failures.
        $graded = $this->attempts()->whereNotNull('is_passed')->count();
        $passed = $this->attempts()->where('is_passed', true)->count();
        $quizzes = $this->quizzes()->select('id', 'title', 'type')->withCasts(['average_score' => 'float'])->addSelect([
            'attempts' => $this->attempts()->whereColumn('quiz_id', 'quizzes.id')->selectRaw('count(*)'),
            'average_score' => $this->attempts()->whereColumn('quiz_id', 'quizzes.id')->selectRaw('avg(score)'),
        ])->get();

        return [
            'course_performance' => $courses,
            'most_enrolled_courses' => $courses->sortByDesc('enrolled')->take(5)->values(),
            'quiz_performance' => $quizzes,
            'pass_rate' => self::rate($passed, $graded),
            'failure_rate' => self::rate($graded - $passed, $graded),
            'course_completion_rate' => self::rate($courses->sum('completed'), $courses->sum('enrolled')),
            'total_watch_hours' => round($courses->sum('watch_seconds') / 3600, 2),
            'most_watched_lessons' => $this->progress()
                ->selectRaw('lesson_id, lessons.title, sum(watched_seconds) as seconds')
                ->groupBy('lesson_id', 'lessons.title')
                ->orderByDesc('seconds')->limit(5)
                ->get()->map(function ($lesson) {
                    $lesson->seconds = (int) $lesson->seconds;

                    return $lesson;
                }),
            'average_quiz_score' => $this->attempts()->average('score'),
        ];
    }
}
