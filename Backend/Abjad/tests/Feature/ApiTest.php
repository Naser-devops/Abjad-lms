<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Category;
use App\Models\Course;
use App\Models\Instructor;
use App\Models\Level;
use App\Models\Question;
use App\Models\Quiz;
use App\Models\QuizAttempt;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class ApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_course_search_filters_and_pagination_only_show_published_courses(): void
    {
        $level = Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        $category = Category::create(['name' => 'Grammar', 'image' => 'grammar.jpg']);
        $instructor = $this->instructor('teacher@example.com');
        $this->course($instructor, $category, $level, 'Arabic grammar', 'published');
        $this->course($instructor, $category, $level, 'Arabic draft', 'draft');

        $this->getJson('/api/courses?search=Arabic&category_id='.$category->id.'&level_id='.$level->id.'&sort_by=title&sort_dir=asc&per_page=1')
            ->assertOk()->assertJsonPath('data.total', 1)->assertJsonPath('data.per_page', 1)
            ->assertJsonPath('data.data.0.title', 'Arabic grammar');
    }

    public function test_instructor_cannot_change_another_instructors_course(): void
    {
        $level = Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        $category = Category::create(['name' => 'Grammar', 'image' => 'grammar.jpg']);
        $owner = $this->instructor('owner@example.com');
        $other = $this->instructor('other@example.com');
        $course = $this->course($owner, $category, $level, 'Arabic grammar', 'draft');

        $this->actingAs($other, 'instructor')->patchJson('/api/instructor/courses/'.$course->id, ['title' => 'Changed'])->assertForbidden();
        $this->assertSame('Arabic grammar', $course->fresh()->title);
    }

    public function test_student_cannot_open_lesson_before_enrollment(): void
    {
        $level = Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        $category = Category::create(['name' => 'Grammar', 'image' => 'grammar.jpg']);
        $course = $this->course($this->instructor('owner@example.com'), $category, $level, 'Arabic grammar', 'published');
        $lesson = $course->lessons()->create(['title' => 'Lesson one', 'video_url' => 'private-video', 'duration_seconds' => 100, 'sort_order' => 1]);
        $student = User::factory()->create(['level_id' => $level->id])->fresh();

        $this->actingAs($student, 'student')->getJson('/api/courses/'.$course->id.'/lessons/'.$lesson->id)->assertForbidden();
        $this->postJson('/api/student/courses/'.$course->id.'/enroll')->assertCreated();
        $this->getJson('/api/courses/'.$course->id.'/lessons/'.$lesson->id)->assertOk()->assertJsonPath('data.video_url', 'private-video');
        $student->status = 'suspended';
        $student->save();
        $this->getJson('/api/courses/'.$course->id.'/lessons/'.$lesson->id)->assertForbidden();
    }

    public function test_tutor_returns_safe_error_when_upstream_fails(): void
    {
        config(['services.gemini.key' => 'test-key', 'services.gemini.model' => 'test-model']);
        Http::fake(['generativelanguage.googleapis.com/*' => Http::response(['error' => 'secret upstream detail'], 500)]);
        $level = Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        $student = User::factory()->create(['level_id' => $level->id])->fresh();

        $this->actingAs($student, 'student')->postJson('/api/student/tutor/converse', ['message' => 'ما معنى كتاب؟'])
            ->assertStatus(503)->assertDontSee('secret upstream detail');
    }

    public function test_student_profile_requires_authentication_and_only_updates_safe_fields(): void
    {
        $level = Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        $student = User::factory()->create(['level_id' => $level->id])->fresh();

        $this->getJson('/api/student/me')->assertUnauthorized();
        $this->actingAs($student, 'student')->getJson('/api/student/me')->assertOk()->assertJsonPath('data.id', $student->id);
        $this->patchJson('/api/student/me', ['name' => 'New name', 'status' => 'suspended'])->assertOk()->assertJsonPath('data.name', 'New name');
        $this->assertSame('active', $student->fresh()->status);
    }

    public function test_role_dashboards_use_real_counts_and_enforce_role_access(): void
    {
        $level = Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        $category = Category::create(['name' => 'Grammar', 'image' => 'grammar.jpg']);
        $instructor = $this->instructor('owner@example.com')->fresh();
        $this->course($instructor, $category, $level, 'Arabic grammar', 'published');
        $student = User::factory()->create(['level_id' => $level->id])->fresh();
        $admin = new Admin(['name' => 'Admin']);
        $admin->email = 'admin@example.com';
        $admin->password = 'password123';
        $admin->save();

        $this->actingAs($student, 'student')->getJson('/api/admin/dashboard')->assertForbidden();
        auth('student')->logout();
        Auth::forgetGuards();
        $this->actingAs($instructor, 'instructor')->getJson('/api/instructor/dashboard')->assertOk()->assertJsonPath('data.total_courses', 1);
        auth('instructor')->logout();
        Auth::forgetGuards();
        $this->actingAs($admin, 'admin')->getJson('/api/admin/dashboard')->assertOk()->assertJsonPath('data.total_students', 1)->assertJsonPath('data.total_instructors', 1)->assertJsonPath('data.total_courses', 1);
    }

    public function test_course_quiz_is_graded_on_server_without_exposing_answers(): void
    {
        $level = Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        $category = Category::create(['name' => 'Grammar', 'image' => 'grammar.jpg']);
        $course = $this->course($this->instructor('owner@example.com'), $category, $level, 'Arabic grammar', 'published');
        $student = User::factory()->create(['level_id' => $level->id])->fresh();
        $quiz = new Quiz(['title' => 'First quiz']);
        $quiz->type = 'course';
        $quiz->course_id = $course->id;
        $quiz->status = 'published';
        $quiz->passing_score = 50;
        $quiz->save();
        $question = $this->question($quiz, 1);

        $this->actingAs($student, 'student')->postJson('/api/student/courses/'.$course->id.'/enroll')->assertCreated();
        $question->explanation = 'Hidden explanation';
        $question->save();
        $this->getJson('/api/student/courses/'.$course->id.'/quizzes/'.$quiz->id)->assertOk()
            ->assertDontSee('correct_answer')->assertDontSee('Hidden explanation')->assertDontSee('passing_score');
        $this->postJson('/api/student/courses/'.$course->id.'/quizzes/'.$quiz->id.'/submit', ['answers' => [['question_id' => $question->id, 'value' => 'A']]])
            ->assertCreated()->assertJsonPath('data.score', '100.00')->assertJsonPath('data.is_passed', true);
        $otherStudent = User::factory()->create(['level_id' => $level->id]);
        $otherAttempt = new QuizAttempt;
        $otherAttempt->quiz_id = $quiz->id;
        $otherAttempt->user_id = $otherStudent->id;
        $otherAttempt->attempt_number = 1;
        $otherAttempt->answers = [['question_id' => $question->id, 'value' => 'B']];
        $otherAttempt->score = 0;
        $otherAttempt->submitted_at = now();
        $otherAttempt->save();
        $this->getJson('/api/student/courses/'.$course->id.'/quizzes/'.$quiz->id.'/attempts')->assertOk()->assertJsonPath('data.total', 1);
    }

    public function test_placement_requires_fifteen_answers_and_assigns_level(): void
    {
        $level = Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        Level::create(['name' => 'Intermediate', 'sort_order' => 2]);
        $advanced = Level::create(['name' => 'Advanced', 'sort_order' => 3]);
        $student = User::factory()->create(['level_id' => $level->id])->fresh();
        $quiz = new Quiz(['title' => 'Placement']);
        $quiz->type = 'placement';
        $quiz->status = 'published';
        $quiz->save();
        $answers = [];
        for ($number = 1; $number <= 15; $number++) {
            $question = $this->question($quiz, $number);
            $question->explanation = 'Secret placement explanation';
            $question->save();
            $answers[] = ['question_id' => $question->id, 'value' => 'A'];
        }

        $this->actingAs($student, 'student')->getJson('/api/student/placement')->assertOk()
            ->assertDontSee('correct_answer')->assertDontSee('Secret placement explanation');
        $this->actingAs($student, 'student')->postJson('/api/student/placement/submit', ['answers' => array_slice($answers, 0, 14)])->assertUnprocessable();
        $this->postJson('/api/student/placement/submit', ['answers' => $answers])->assertCreated()
            ->assertJsonPath('data.attempt.score', '100.00')->assertJsonPath('data.level.id', $advanced->id);
        $this->assertSame($advanced->id, $student->fresh()->level_id);
        $this->getJson('/api/student/placement/result')->assertOk()->assertJsonPath('data.classification_pending', false);
        $this->postJson('/api/student/placement/submit', ['answers' => $answers])->assertStatus(409);
    }

    public function test_quiz_attempts_require_owner_or_student_role(): void
    {
        $level = Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        $category = Category::create(['name' => 'Grammar', 'image' => 'grammar.jpg']);
        $owner = $this->instructor('owner@example.com');
        $other = $this->instructor('other@example.com');
        $course = $this->course($owner, $category, $level, 'Arabic grammar', 'published');
        $quiz = new Quiz(['title' => 'Quiz']);
        $quiz->type = 'course';
        $quiz->course_id = $course->id;
        $quiz->status = 'published';
        $quiz->save();

        $url = '/api/instructor/courses/'.$course->id.'/quizzes/'.$quiz->id.'/attempts';
        $this->actingAs($other, 'instructor')->getJson($url)->assertForbidden();
        auth('instructor')->logout();
        Auth::forgetGuards();
        $this->actingAs($owner, 'instructor')->getJson($url)->assertOk();
    }

    public function test_question_answer_must_match_valid_options(): void
    {
        $level = Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        $category = Category::create(['name' => 'Grammar', 'image' => 'grammar.jpg']);
        $owner = $this->instructor('owner@example.com');
        $course = $this->course($owner, $category, $level, 'Arabic grammar', 'draft');
        $quiz = new Quiz(['title' => 'Quiz']);
        $quiz->type = 'course';
        $quiz->course_id = $course->id;
        $quiz->status = 'draft';
        $quiz->save();
        $url = '/api/instructor/courses/'.$course->id.'/quizzes/'.$quiz->id.'/questions';
        $this->actingAs($owner, 'instructor');
        $this->postJson($url, ['question_text' => 'Choose', 'question_type' => 'mcq', 'options' => ['A'], 'correct_answer' => ['value' => 'A'], 'sort_order' => 1])->assertUnprocessable();
        $this->postJson($url, ['question_text' => 'Choose', 'question_type' => 'mcq', 'options' => ['A', 'B'], 'correct_answer' => ['value' => 'C'], 'sort_order' => 1])->assertUnprocessable();
        $this->postJson($url, ['question_text' => 'Choose', 'question_type' => 'true_false', 'correct_answer' => ['value' => 'yes'], 'sort_order' => 1])->assertUnprocessable();
        $this->postJson($url, ['question_text' => 'Choose', 'question_type' => 'mcq', 'options' => ['A', 'B'], 'correct_answer' => ['value' => 'A'], 'sort_order' => 1])->assertCreated();
    }

    public function test_inactive_category_is_hidden_from_public_detail(): void
    {
        $category = Category::create(['name' => 'Hidden', 'image' => 'hidden.jpg']);
        $category->status = 'inactive';
        $category->save();
        $this->getJson('/api/categories/'.$category->id)->assertNotFound();
        $admin = new Admin(['name' => 'Admin']);
        $admin->email = 'admin@example.com';
        $admin->password = 'password123';
        $admin->save();
        $this->actingAs($admin, 'admin')->getJson('/api/categories/'.$category->id)->assertOk();
    }

    private function question(Quiz $quiz, int $sortOrder): Question
    {
        $question = new Question(['question_text' => 'Choose A', 'question_type' => 'mcq', 'options' => ['A', 'B'], 'sort_order' => $sortOrder]);
        $question->quiz_id = $quiz->id;
        $question->correct_answer = ['value' => 'A'];
        $question->points = 1;
        $question->save();

        return $question;
    }

    private function instructor(string $email): Instructor
    {
        $instructor = new Instructor(['name' => 'Teacher', 'phone' => '123', 'specialization' => 'Arabic', 'qualification' => 'Degree']);
        $instructor->email = $email;
        $instructor->password = 'password123';
        $instructor->cv = 'cv.pdf';
        $instructor->certificates = [];
        $instructor->approval_status = 'approved';
        $instructor->status = 'active';
        $instructor->save();

        return $instructor;
    }

    private function course(Instructor $instructor, Category $category, Level $level, string $title, string $status): Course
    {
        $course = new Course(['title' => $title, 'description' => 'Description', 'thumbnail' => 'image.jpg']);
        $course->instructor_id = $instructor->id;
        $course->category_id = $category->id;
        $course->level_id = $level->id;
        $course->status = $status;
        $course->save();

        return $course;
    }
}
