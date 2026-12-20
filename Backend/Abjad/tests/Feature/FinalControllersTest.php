<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Category;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Instructor;
use App\Models\Level;
use App\Models\Progress;
use App\Models\Question;
use App\Models\Quiz;
use App\Models\SubscriptionPlan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Tests\TestCase;

class FinalControllersTest extends TestCase
{
    use RefreshDatabase;

    public function test_placement_classifies_by_correct_count_and_preserves_weighted_score(): void
    {
        $levels = [
            'Beginner' => Level::create(['name' => 'Beginner', 'sort_order' => 1]),
            'Intermediate' => Level::create(['name' => 'Intermediate', 'sort_order' => 2]),
            'Advanced' => Level::create(['name' => 'Advanced', 'sort_order' => 3]),
        ];
        $quiz = new Quiz(['title' => 'Placement']);
        $quiz->type = 'placement';
        $quiz->status = 'published';
        $quiz->save();
        $questions = [];
        for ($number = 1; $number <= 15; $number++) {
            $question = new Question(['question_text' => 'Question '.$number, 'question_type' => 'mcq', 'options' => ['A', 'B'], 'sort_order' => $number]);
            $question->quiz_id = $quiz->id;
            $question->correct_answer = ['value' => 'A'];
            $question->points = $number === 1 ? 10 : 1;
            $question->save();
            $questions[] = $question;
        }

        foreach ([0 => 'Beginner', 5 => 'Beginner', 6 => 'Intermediate', 10 => 'Intermediate', 11 => 'Advanced', 15 => 'Advanced'] as $correct => $levelName) {
            $student = User::factory()->create(['level_id' => $levels['Beginner']->id])->fresh();
            $answers = [];
            foreach ($questions as $index => $question) {
                $answers[] = ['question_id' => $question->id, 'value' => $index < $correct ? 'A' : 'B'];
            }
            Auth::forgetGuards();
            $this->actingAs($student, 'student')->postJson('/api/student/placement/submit', ['answers' => $answers])
                ->assertCreated()->assertJsonPath('data.correct_answers_count', $correct)
                ->assertJsonPath('data.level.id', $levels[$levelName]->id)
                ->assertJsonPath('data.classification_pending', false);
            $this->assertSame($levels[$levelName]->id, $student->fresh()->level_id);
            $this->assertTrue((bool) $student->fresh()->placement_test_taken);
            if ($correct === 5) {
                $this->assertSame('58.33', $quiz->quizAttempts()->where('user_id', $student->id)->first()->score);
            }
            auth('student')->logout();
        }
    }

    public function test_placement_reports_missing_level_and_rejects_invalid_answers(): void
    {
        $beginner = Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        $student = User::factory()->create(['level_id' => $beginner->id])->fresh();
        $quiz = new Quiz(['title' => 'Placement']);
        $quiz->type = 'placement';
        $quiz->status = 'published';
        $quiz->save();
        $answers = [];
        for ($number = 1; $number <= 15; $number++) {
            $question = new Question(['question_text' => 'Question '.$number, 'question_type' => 'mcq', 'options' => ['A', 'B'], 'sort_order' => $number]);
            $question->quiz_id = $quiz->id;
            $question->correct_answer = ['value' => 'A'];
            $question->points = 1;
            $question->save();
            $answers[] = ['question_id' => $question->id, 'value' => 'A'];
        }
        $this->actingAs($student, 'student');
        $invalid = $answers;
        $invalid[0]['value'] = 'Z';
        $this->postJson('/api/student/placement/submit', ['answers' => $invalid])->assertUnprocessable();
        $this->postJson('/api/student/placement/submit', ['answers' => $answers])->assertStatus(409);
        $this->assertFalse((bool) $student->fresh()->placement_test_taken);
        $this->assertSame(0, $quiz->quizAttempts()->count());
    }

    public function test_placement_without_audio_preserves_scope_and_identifies_the_variant(): void
    {
        $this->seed(\Database\Seeders\PlacementTestSeeder::class);
        $student = User::factory()->create()->fresh();
        $this->actingAs($student, 'student');
        $standard = $this->getJson('/api/student/placement')->assertOk()->json('data.questions');
        $questions = $this->getJson('/api/student/placement?variant=without_audio')
            ->assertOk()->assertJsonCount(12, 'data.questions')->json('data.questions');
        $answers = array_map(fn ($question) => ['question_id' => $question['id'], 'value' => $question['options'][0]], $questions);
        $excluded = array_values(array_filter($standard, fn ($question) => $question['audio_url']));
        $wrong = $answers;
        $wrong[0] = ['question_id' => $excluded[0]['id'], 'value' => $excluded[0]['options'][0]];
        $this->postJson('/api/student/placement/submit', ['variant' => 'without_audio', 'answers' => $wrong])->assertUnprocessable();
        $this->postJson('/api/student/placement/submit', ['answers' => $answers])->assertUnprocessable();
        $this->postJson('/api/student/placement/submit', ['variant' => 'without_audio', 'answers' => $answers])
            ->assertCreated()->assertJsonPath('data.attempt.assessment_variant', 'without_audio');
        $this->getJson('/api/student/placement/result')
            ->assertOk()->assertJsonPath('data.attempt.assessment_variant', 'without_audio');
    }

    public function test_dashboards_use_owned_learning_records(): void
    {
        $level = Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        $category = Category::create(['name' => 'Grammar', 'image' => 'grammar.jpg']);
        $instructor = new Instructor(['name' => 'Teacher', 'phone' => '123']);
        $instructor->email = 'teacher@example.com';
        $instructor->password = 'password123';
        $instructor->status = 'active';
        $instructor->save();
        $application = $instructor->application()->create(['specialization' => 'Arabic', 'qualification' => 'Degree', 'cv' => 'cv.pdf', 'certificates' => []]);
        $application->approval_status = 'approved';
        $application->save();
        $course = new Course(['title' => 'Course', 'description' => 'Description', 'thumbnail' => 'image.jpg']);
        $course->instructor_id = $instructor->id;
        $course->category_id = $category->id;
        $course->level_id = $level->id;
        $course->status = 'published';
        $course->save();
        $lesson = $course->lessons()->create(['title' => 'Lesson', 'video_url' => 'video', 'duration_seconds' => 60, 'sort_order' => 1]);
        $student = User::factory()->create(['level_id' => $level->id])->fresh();
        $enrollment = new Enrollment;
        $enrollment->user_id = $student->id;
        $enrollment->course_id = $course->id;
        $enrollment->status = 'completed';
        $enrollment->enrolled_at = now();
        $enrollment->save();
        $progress = new Progress;
        $progress->enrollment_id = $enrollment->id;
        $progress->lesson_id = $lesson->id;
        $progress->is_completed = true;
        $progress->save();

        $this->actingAs($student, 'student')->getJson('/api/student/dashboard')->assertOk()
            ->assertJsonPath('data.overall_learning_progress', 100)
            ->assertJsonPath('data.completed_courses', 1);
        auth('student')->logout();
        Auth::forgetGuards();
        $this->actingAs($instructor, 'instructor')->getJson('/api/instructor/dashboard')->assertOk()
            ->assertJsonPath('data.student_progress.completed_lessons', 1)
            ->assertJsonPath('data.student_progress.percentage', 100);
        auth('instructor')->logout();
        Auth::forgetGuards();
        $admin = new Admin(['name' => 'Admin']);
        $admin->email = 'admin@example.com';
        $admin->password = 'password123';
        $admin->save();
        $this->actingAs($admin, 'admin')->getJson('/api/admin/dashboard')->assertOk()
            ->assertJsonPath('data.total_enrollments', 1)
            ->assertJsonPath('data.completed_enrollments', 1);
    }

    public function test_plan_detail_hides_inactive_plan_from_public(): void
    {
        $plan = new SubscriptionPlan(['name' => 'Monthly', 'billing_cycle' => 'monthly']);
        $plan->price = 10;
        $plan->currency = 'USD';
        $plan->is_active = false;
        $plan->save();
        $this->getJson('/api/plans/'.$plan->id)->assertNotFound();
        $admin = new Admin(['name' => 'Admin']);
        $admin->email = 'admin@example.com';
        $admin->password = 'password123';
        $admin->save();
        $this->actingAs($admin, 'admin')->getJson('/api/plans/'.$plan->id)->assertOk();
    }

    public function test_plan_search_filter_sort_and_pagination_work_together(): void
    {
        foreach ([10, 30] as $price) {
            $plan = new SubscriptionPlan(['name' => 'Arabic '.$price, 'billing_cycle' => 'monthly']);
            $plan->price = $price;
            $plan->currency = 'USD';
            $plan->is_active = true;
            $plan->save();
        }
        $other = new SubscriptionPlan(['name' => 'Arabic yearly', 'billing_cycle' => 'yearly']);
        $other->price = 50;
        $other->currency = 'USD';
        $other->is_active = true;
        $other->save();

        $this->getJson('/api/plans?search=Arabic&billing_cycle=monthly&sort_by=price&sort_dir=desc&per_page=1')
            ->assertOk()->assertJsonPath('data.total', 2)->assertJsonPath('data.per_page', 1)
            ->assertJsonPath('data.data.0.name', 'Arabic 30');
    }
}
