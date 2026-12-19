<?php

namespace Database\Seeders;

use App\Models\Admin;
use App\Models\Category;
use App\Models\Course;
use App\Models\Instructor;
use App\Models\Lesson;
use App\Models\Level;
use App\Models\Quiz;
use App\Models\Subscription;
use App\Models\SubscriptionPlan;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class DemoSeeder extends Seeder
{
    public const PASSWORD = 'AbjadDemo2026!';

    private const ALPHABET_VIDEO = 'j9BwXWpzB1Y';

    private const GREETINGS_VIDEO = 'hEApCv1bIeg';

    private const THANK_YOU_VIDEO = 'RnGzuI-A274';

    public function run(): void
    {
        if (! app()->environment('local', 'testing')) {
            throw new RuntimeException('DemoSeeder is available only in local and testing environments.');
        }

        Cache::lock('abjad-demo-seeder', 120)->block(10, function () {
            DB::transaction(function () {
                $this->call(PlacementTestSeeder::class);
                $now = CarbonImmutable::now();
                $beginner = Level::where('name', 'Beginner')->firstOrFail();
                $intermediate = Level::where('name', 'Intermediate')->firstOrFail();

                Admin::firstOrCreate(['email' => 'admin@abjad.test'], [
                    'name' => 'مدير أبجد التجريبي',
                    'password' => self::PASSWORD,
                ]);
                $teacher = $this->instructor('instructor@abjad.test', 'ليلى منصور', 'تعليم القراءة والكتابة', $now);
                $coTeacher = $this->instructor('instructor.conversation@abjad.test', 'عمر خليل', 'المحادثة باللغة العربية', $now);
                $this->instructor('applicant@abjad.test', 'مريم صالح', 'تعليم العربية للناطقين بغيرها', $now, 'pending');
                $student = $this->student('student@abjad.test', 'آدم يوسف', $beginner, placed: true);
                $graduate = $this->student('graduate@abjad.test', 'سارة أمين', $beginner, placed: true);
                $this->student('placement@abjad.test', 'لينا علي', $beginner);
                $applicant = $this->student('subscriber@abjad.test', 'نور سمير', $beginner);

                $reading = $this->category('القراءة والكتابة · تجريبي', 'تعرّف إلى الحروف واقرأ الكلمات الأولى.', self::ALPHABET_VIDEO);
                $speaking = $this->category('المحادثة · تجريبي', 'تدرّب على العبارات المستخدمة في المحادثات اليومية.', self::GREETINGS_VIDEO);
                $monthly = SubscriptionPlan::firstOrCreate(['name' => 'أبجد التجريبي الشهري'], [
                    'description' => 'خطة تجريبية لمعاينة التسجيل في الدورات.',
                    'billing_cycle' => 'monthly', 'price' => 0, 'currency' => 'USD', 'is_active' => true,
                ]);
                $annual = SubscriptionPlan::firstOrCreate(['name' => 'أبجد التجريبي السنوي'], [
                    'description' => 'خطة تجريبية لعرض الاشتراكات وسجل المدفوعات.',
                    'billing_cycle' => 'yearly', 'price' => 48, 'currency' => 'USD', 'is_active' => true,
                ]);

                $alphabet = $this->course($teacher, $reading, $beginner, 'الحروف العربية', self::ALPHABET_VIDEO, $now);
                $greetings = $this->course($coTeacher, $speaking, $beginner, 'التحية والتعارف', self::GREETINGS_VIDEO, $now);
                $phrases = $this->course($coTeacher, $speaking, $intermediate, 'عبارات للمواقف اليومية', self::THANK_YOU_VIDEO, $now);
                $this->course($teacher, $reading, $intermediate, 'القراءة من السياق', self::ALPHABET_VIDEO, $now, 'draft');

                $this->lesson($alphabet, 1, 'أشكال الحروف العربية', self::ALPHABET_VIDEO, 180);
                $firstGreeting = $this->lesson($greetings, 1, 'كيف تُلقي التحية؟', self::GREETINGS_VIDEO, 180);
                $this->lesson($greetings, 2, 'كيف تقول شكرًا؟', self::THANK_YOU_VIDEO, 180);
                $this->lesson($phrases, 1, 'الشكر والردّ عليه', self::THANK_YOU_VIDEO, 180);

                $greetingQuestion = ['ماذا تقول لتحيّة شخص؟', ['مرحبًا', 'إلى اللقاء', 'شكرًا'], 'مرحبًا'];
                $thanksQuestion = ['ماذا تقول عندما يساعدك أحد؟', ['أين؟', 'شكرًا', 'صباح الخير'], 'شكرًا'];
                $this->quiz('تمرين التحية · تجريبي', 'exercise', ['lesson_id' => $firstGreeting->id], [$greetingQuestion]);
                $greetingQuiz = $this->quiz('اختبار التحية والتعارف · تجريبي', 'course', ['course_id' => $greetings->id], [$greetingQuestion, $thanksQuestion]);
                // The API expects a single published exam for a level.
                if (! $beginner->quizzes()->where('type', 'level')->where('status', 'published')->exists()) {
                    $this->quiz('اختبار المستوى المبتدئ · تجريبي', 'level', ['level_id' => $beginner->id], [$greetingQuestion, $thanksQuestion]);
                }

                $subscription = $this->subscribe($student, $annual, 'abjad-demo-student-annual', $now);
                $this->subscribe($graduate, $annual, 'abjad-demo-graduate-annual', $now);
                $applicant->subscriptions()->firstOrCreate(['plan_id' => $monthly->id], [
                    'starts_at' => $now, 'ends_at' => $now, 'auto_renew' => false, 'status' => 'pending',
                ]);
                $payment = $subscription->payments()->firstOrCreate(['transaction_id' => 'abjad-demo-payment-001'], [
                    'amount' => 48, 'currency' => 'USD', 'payment_method' => 'stripe', 'status' => 'paid',
                    'paid_at' => $subscription->starts_at,
                ]);

                $this->enroll($student, $alphabet, 1, $now);
                $this->enroll($student, $greetings, 1, $now);
                $this->enroll($graduate, $alphabet, 1, $now);
                $this->enroll($graduate, $greetings, 2, $now);
                $placement = Quiz::where('type', 'placement')->where('status', 'published')->sole();
                $this->attempt($student, $placement, 5, $now);
                $this->attempt($graduate, $placement, 4, $now);
                $this->attempt($graduate, $greetingQuiz, 2, $now);

                $student->reviews()->firstOrCreate(['course_id' => $alphabet->id], [
                    'course_rating' => 5, 'instructor_rating' => 5,
                    'comment' => 'سهولة ترتيب الدروس ساعدتني على التعرّف إلى الحروف.',
                ]);
                $graduate->reviews()->firstOrCreate(['course_id' => $greetings->id], [
                    'course_rating' => 4, 'instructor_rating' => 5,
                    'comment' => 'أصبحت أستطيع التحية والتعريف بنفسي بالعربية.',
                ]);

                $this->instructorActivity($teacher, CarbonImmutable::instance($payment->paid_at));
            });
        });
    }

    private function instructor(
        string $email,
        string $name,
        string $specialization,
        CarbonImmutable $now,
        string $approval = 'approved',
    ): Instructor {
        $instructor = Instructor::withTrashed()->firstOrCreate(['email' => $email], [
            'name' => $name, 'password' => self::PASSWORD,
            'bio' => 'حساب مدرّس تجريبي لعرض تجربة التعليم على منصة أبجد.',
        ]);
        if ($instructor->trashed()) {
            throw new RuntimeException("The demo instructor {$email} is archived.");
        }
        $instructor->application()->firstOrCreate([], [
            'specialization' => $specialization, 'experience_years' => 4,
            'qualification' => 'بكالوريوس اللغة العربية',
            'cv' => '', 'certificates' => [], 'approval_status' => $approval,
            'submitted_at' => $now->subDays(7), 'reviewed_at' => $approval === 'approved' ? $now->subDays(5) : null,
        ]);

        return $instructor;
    }

    private function student(string $email, string $name, Level $level, bool $placed = false): User
    {
        $student = User::withTrashed()->firstOrCreate(['email' => $email], [
            'name' => $name, 'password' => self::PASSWORD, 'level_id' => $level->id,
            'native_language' => 'English', 'placement_test_taken' => $placed,
        ]);
        if ($student->trashed()) {
            throw new RuntimeException("The demo student {$email} is archived.");
        }

        return $student;
    }

    private function category(string $name, string $description, string $video): Category
    {
        return Category::firstOrCreate(['name' => $name], [
            'description' => $description, 'image' => "https://i.ytimg.com/vi/{$video}/hqdefault.jpg", 'status' => 'active',
        ]);
    }

    private function course(
        Instructor $instructor,
        Category $category,
        Level $level,
        string $title,
        string $video,
        CarbonImmutable $now,
        string $status = 'published',
    ): Course {
        $course = $instructor->courses()->withTrashed()->firstOrCreate(['title' => $title.' · تجريبي'], [
            'category_id' => $category->id, 'level_id' => $level->id,
            'description' => "دورة تجريبية في {$title} لتعلّم اللغة العربية خطوة بخطوة.",
            'thumbnail' => "https://i.ytimg.com/vi/{$video}/hqdefault.jpg",
            'status' => $status, 'is_featured' => $status === 'published',
            'published_at' => $status === 'published' ? $now->subDays(4) : null,
        ]);
        if ($course->trashed()) {
            throw new RuntimeException("The demo course {$title} is deleted.");
        }

        return $course;
    }

    private function lesson(Course $course, int $order, string $title, string $video, int $seconds): Lesson
    {
        return $course->lessons()->firstOrCreate(['sort_order' => $order], [
            'title' => $title, 'video_url' => "https://www.youtube.com/watch?v={$video}", 'duration_seconds' => $seconds,
        ]);
    }

    private function quiz(string $title, string $type, array $target, array $questions): Quiz
    {
        $quiz = Quiz::firstOrCreate(['title' => $title, 'type' => $type] + $target, [
            'status' => 'published', 'passing_score' => 50, 'max_attempts' => 3,
        ]);
        foreach ($questions as $index => [$text, $options, $answer]) {
            $quiz->questions()->firstOrCreate(['sort_order' => $index + 1], [
                'question_text' => $text, 'question_type' => 'mcq', 'options' => $options, 'correct_answer' => ['value' => $answer],
            ]);
        }

        return $quiz;
    }

    private function subscribe(User $student, SubscriptionPlan $plan, string $reference, CarbonImmutable $now): Subscription
    {
        $start = $now->subDays(3);

        return $student->subscriptions()->firstOrCreate(['provider_subscription_id' => $reference], [
            'plan_id' => $plan->id, 'starts_at' => $start, 'ends_at' => $start->addYearNoOverflow(),
            'status' => 'active', 'auto_renew' => false,
        ]);
    }

    private function enroll(User $student, Course $course, int $completedLessons, CarbonImmutable $now): void
    {
        $lessons = $course->lessons()->get();
        $completedAt = $now->subDay();
        $completed = $lessons->count() === $completedLessons;
        $enrollment = $student->enrollments()->firstOrCreate(['course_id' => $course->id], [
            'status' => $completed ? 'completed' : 'active', 'enrolled_at' => $now->subDays(2),
            'completed_at' => $completed ? $completedAt : null,
        ]);
        foreach ($lessons->take($completedLessons) as $lesson) {
            $enrollment->progress()->firstOrCreate(['lesson_id' => $lesson->id], [
                'watched_seconds' => $lesson->duration_seconds, 'last_position_seconds' => $lesson->duration_seconds,
                'monthly_watch_seconds' => [$completedAt->format('Y-m') => $lesson->duration_seconds],
                'video_completed' => true, 'is_completed' => true, 'completed_at' => $completedAt,
            ]);
        }
    }

    private function attempt(User $student, Quiz $quiz, int $correctCount, CarbonImmutable $now): void
    {
        $questions = $quiz->questions()->orderBy('sort_order')->get();
        $answers = $questions->map(function ($question, $index) use ($correctCount) {
            $correct = $question->correct_answer['value'];
            $value = $index < $correctCount
                ? $correct
                : collect($question->options)->first(fn ($option) => $option !== $correct);

            return ['question_id' => $question->id, 'value' => $value];
        })->all();
        $score = round($questions->take($correctCount)->sum('points') * 100 / $questions->sum('points'), 2);
        $quiz->quizAttempts()->firstOrCreate(['user_id' => $student->id, 'attempt_number' => 1], [
            'answers' => $answers, 'score' => $score, 'started_at' => $now->subDay()->subMinutes(5),
            'submitted_at' => $now->subDay(),
            'is_passed' => $quiz->passing_score === null ? null : $score >= (float) $quiz->passing_score,
        ]);
    }

    private function instructorActivity(Instructor $instructor, CarbonImmutable $paidAt): void
    {
        $period = $paidAt->startOfMonth()->toDateString();
        $instructor->instructorEarnings()->whereDate('period_month', $period)->firstOrCreate([], [
            'period_month' => $period,
            'watch_seconds' => 360, 'watch_percentage' => 50,
            'amount' => 12, 'currency' => 'USD', 'status' => 'available',
        ]);
        $instructor->withdrawals()->firstOrCreate(['transaction_id' => 'abjad-demo-withdrawal-001'], [
            'amount' => 5, 'currency' => 'USD', 'status' => 'paid',
            'requested_at' => $paidAt->addHours(2), 'processed_at' => $paidAt->addHours(4),
        ]);
        $instructor->notifications()->firstOrCreate(['id' => 'f5a80be7-4f80-4f48-b52c-a6acb47cf179'], [
            'type' => self::class,
            'data' => ['title' => 'تم نشر دورتك التجريبية', 'message' => 'يمكن للطلاب الآن معاينة دورة الحروف العربية.'],
            'created_at' => $paidAt, 'updated_at' => $paidAt,
        ]);
    }
}
