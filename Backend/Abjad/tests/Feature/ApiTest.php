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
use App\Models\Subscription;
use App\Models\SubscriptionPlan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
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

        $this->subscribe($student);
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

    public function test_tutor_speech_requires_a_student_and_returns_playable_wav(): void
    {
        config(['services.gemini.key' => 'test-key', 'services.gemini.speech_model' => 'test-speech-model']);
        $pcm = pack('v*', 0, 120, 0);
        $nativeWav = 'RIFF'.pack('V', 42).'WAVEfmt '.pack('VvvVVvv', 16, 1, 1, 24000, 48000, 2, 16).'data'.pack('V', 6).pack('v*', 0, 42, 0);
        Http::fakeSequence('generativelanguage.googleapis.com/*')->push([
            'candidates' => [['content' => ['parts' => [['inlineData' => [
                'mimeType' => 'audio/l16; rate=24000; channels=1',
                'data' => base64_encode($pcm),
            ]]]]]],
        ])->push([
            'candidates' => [['content' => ['parts' => [['inlineData' => [
                'mimeType' => 'audio/wav',
                'data' => base64_encode($nativeWav),
            ]]]]]],
        ]);
        $level = Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        $student = User::factory()->create(['level_id' => $level->id])->fresh();
        $path = '/api/student/tutor/speech';
        $message = ['text' => 'مرحبا'];

        $this->postJson($path, $message)->assertUnauthorized();
        Http::assertNothingSent();

        $response = $this->actingAs($student, 'student')->postJson($path, $message)
            ->assertOk()->assertHeader('Content-Type', 'audio/wav');
        $wav = $response->getContent();
        $this->assertSame('RIFF', substr($wav, 0, 4));
        $this->assertSame(24000, unpack('V', substr($wav, 24, 4))[1]);
        $this->assertSame($pcm, substr($wav, 44));

        $this->postJson($path, $message)->assertOk()->assertContent($nativeWav);
        Http::assertSent(fn ($request) => $request['contents'][0]['parts'][0]['text'] === $message['text']);
    }

    public function test_tutor_uses_the_latest_message_language_and_treats_the_microphone_language_as_a_hint(): void
    {
        config(['services.gemini.key' => 'test-key', 'services.gemini.model' => 'test-model']);
        Http::fake(['generativelanguage.googleapis.com/*' => Http::response([
            'candidates' => [['content' => ['parts' => [['text' => 'It means book.']]]]],
        ])]);
        $level = Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        $student = User::factory()->create(['level_id' => $level->id])->fresh();
        $message = 'What does كِتاب mean?';

        $this->actingAs($student, 'student')->postJson('/api/student/tutor/converse', [
            'message' => $message,
            'language' => 'ar-SA',
            'history' => [['role' => 'user', 'text' => 'مرحبا'], ['role' => 'model', 'text' => 'أهلاً وسهلاً']],
        ])->assertOk()->assertJsonPath('data.reply', 'It means book.');

        Http::assertSent(fn ($request) => str_contains($request['systemInstruction']['parts'][0]['text'], 'language of the most recent user message')
            && str_contains($request['systemInstruction']['parts'][0]['text'], 'If the language of the latest message is unclear')
            && str_contains($request['systemInstruction']['parts'][0]['text'], 'microphone language: Arabic')
            && $request['contents'][2]['parts'][0]['text'] === $message);

        $this->postJson('/api/student/tutor/converse', [
            'message' => 'ما معنى كلمة كتاب بالإنجليزي؟',
            'language' => 'en-US',
        ])->assertOk();

        Http::assertSent(fn ($request) => str_contains($request['systemInstruction']['parts'][0]['text'], 'The latest question is written in Arabic')
            && ! str_contains($request['systemInstruction']['parts'][0]['text'], 'microphone language: English'));
    }

    public function test_tutor_transcription_accepts_a_student_recording(): void
    {
        config(['services.gemini.key' => 'test-key', 'services.gemini.model' => 'test-model']);
        Http::fake(['generativelanguage.googleapis.com/*' => Http::response([
            'candidates' => [['content' => ['parts' => [['text' => 'صباح الخير']]]]],
        ])]);
        $level = Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        $student = User::factory()->create(['level_id' => $level->id])->fresh();
        $path = '/api/student/tutor/transcribe';
        $request = ['language' => 'ar-SA'];

        $this->postJson($path, $request)->assertUnauthorized();
        $this->actingAs($student, 'student')->postJson($path, $request)->assertUnprocessable();
        Http::assertNothingSent();

        $this->post($path, $request + ['audio' => UploadedFile::fake()->create('recording.webm', 1, 'video/webm')], ['Accept' => 'application/json'])
            ->assertOk()->assertJsonPath('data.transcript', 'صباح الخير');
        Http::assertSent(fn ($request) => $request['contents'][0]['parts'][0]['inline_data']['mime_type'] === 'audio/webm');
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

        $this->subscribe($student);
        $this->actingAs($student, 'student')->postJson('/api/student/courses/'.$course->id.'/enroll')->assertUnprocessable();
        $this->addLesson($course);
        $this->postJson('/api/student/courses/'.$course->id.'/enroll')->assertCreated();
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

    private function addLesson(Course $course)
    {
        return $course->lessons()->create([
            'title' => 'First', 'video_url' => 'https://youtu.be/abcdefghijk',
            'duration_seconds' => 120, 'sort_order' => 1,
        ]);
    }

    private function studyFixture(): array
    {
        $student = User::factory()->create()->fresh();
        $owner = $this->instructor('lessons@example.com');
        $category = Category::create(['name' => 'Arabic', 'image' => 'image.jpg']);
        $course = $this->course($owner, $category, $student->level, 'Writing', 'published');
        $lesson = $this->addLesson($course);
        $this->subscribe($student);
        $id = $this->actingAs($student, 'student')
            ->postJson('/api/student/courses/'.$course->id.'/enroll')->assertCreated()->json('data.id');

        return [$student, $owner, $course, $lesson, $id];
    }

    public function test_timed_quiz_requires_start_and_resumes_without_resetting_time(): void
    {
        [$student, $owner, $course] = $this->studyFixture();
        $quiz = new Quiz(['title' => 'Timed']);
        $quiz->type = 'course';
        $quiz->course_id = $course->id;
        $quiz->status = 'published';
        $quiz->time_limit_minutes = 1;
        $quiz->max_attempts = 2;
        $quiz->save();
        $question = $this->question($quiz, 1);
        $url = '/api/student/courses/'.$course->id.'/quizzes/'.$quiz->id;
        $body = ['answers' => [['question_id' => $question->id, 'value' => 'A']]];
        $this->getJson($url)->assertOk()->assertJsonCount(0, 'data.questions')->assertJsonPath('data.questions_count', 1);
        $this->postJson($url.'/submit', $body)->assertStatus(409);
        $this->freezeTime();
        $first = $this->postJson($url.'/start')->assertOk()->assertJsonCount(1, 'data.questions')
            ->assertDontSee('correct_answer')->assertJsonPath('data.seconds_remaining', 60)->json('data.attempt_id');
        $this->travel(25)->seconds();
        $this->postJson($url.'/start')->assertJsonPath('data.attempt_id', $first)->assertJsonPath('data.seconds_remaining', 35);
        $this->getJson($url.'/attempts')->assertJsonPath('data.total', 0);
        $this->travel(35)->seconds();
        $this->postJson($url.'/submit', $body + ['attempt_id' => $first])->assertStatus(409);
        $second = $this->postJson($url.'/start')->assertOk()->json('data.attempt_id');
        $this->assertNotSame($first, $second);
        $this->postJson($url.'/submit', [
            'attempt_id' => $second,
            'answers' => [['question_id' => $question->id, 'value' => 'not an option']],
        ])->assertUnprocessable();
        $this->assertDatabaseHas('quiz_attempts', ['id' => $second, 'submitted_at' => null]);
        $this->postJson($url.'/submit', $body + ['attempt_id' => $second])->assertCreated()->assertJsonPath('data.score', '100.00');
        $this->postJson($url.'/submit', $body + ['attempt_id' => $second])->assertStatus(409);
        $this->postJson($url.'/start')->assertStatus(409);
        $this->assertDatabaseHas('quiz_attempts', ['id' => $first, 'user_id' => $student->id, 'score' => null]);
        $this->assertDatabaseCount('quiz_attempts', 2);
        $this->travelBack();

        Auth::forgetGuards();
        $results = '/api/instructor/courses/'.$course->id.'/quizzes/'.$quiz->id.'/attempts';
        $this->actingAs($owner, 'instructor')->getJson($results)->assertOk()->assertJsonPath('data.total', 1);
        $this->getJson($results.'/'.$first)->assertNotFound();
        $this->getJson($results.'/'.$second)->assertOk()->assertJsonPath('data.id', $second);
    }

    public function test_lesson_updates_keep_progress_and_return_only_the_students_own_review(): void
    {
        [$student, $owner, $course, $lesson, $id] = $this->studyFixture();
        $base = '/api/student/enrollments/'.$id;
        $progress = $base.'/lessons/'.$lesson->id;
        $this->getJson($base)->assertJsonPath('data.own_review', null);
        $this->postJson('/api/student/courses/'.$course->id.'/reviews', ['course_rating' => 5, 'instructor_rating' => 4])->assertCreated();
        $this->postJson('/api/student/courses/'.$course->id.'/reviews', ['course_rating' => 1, 'instructor_rating' => 1])->assertStatus(409);
        $this->assertDatabaseCount('reviews', 1);
        $this->getJson($base)->assertJsonPath('data.own_review.user_id', $student->id);
        $this->postJson($progress.'/watch', ['seconds' => 31])->assertUnprocessable();
        $this->postJson($progress.'/watch', ['seconds' => 15])->assertNoContent();
        $this->assertDatabaseHas('progress', ['enrollment_id' => $id, 'watched_seconds' => 15, 'is_completed' => false]);
        $this->postJson($progress.'/complete')->assertJsonPath('data.status', 'completed');
        $this->getJson('/api/student/enrollments')->assertJsonPath('data.data.0.course.lessons_count', 1);
        Auth::forgetGuards();
        $url = '/api/instructor/courses/'.$course->id.'/lessons';
        $next = $this->actingAs($owner, 'instructor')->postJson($url, [
            'title' => 'Second', 'duration_seconds' => 60, 'video_url' => 'https://youtu.be/abcdefghijk',
        ])->assertCreated()->json('data.id');
        $this->assertDatabaseHas('enrollments', ['id' => $id, 'status' => 'active', 'completed_at' => null]);
        $this->assertDatabaseHas('progress', ['enrollment_id' => $id, 'watched_seconds' => 15, 'is_completed' => true]);
        $this->deleteJson($url.'/'.$next)->assertNoContent();
        $this->assertDatabaseHas('enrollments', ['id' => $id, 'status' => 'completed']);
    }

    public function test_legacy_subscription_requests_can_be_reviewed_without_fabricating_payment(): void
    {
        $student = User::factory()->create()->fresh();
        $plan = new SubscriptionPlan(['name' => 'Monthly', 'billing_cycle' => 'monthly']);
        $plan->price = 10;
        $plan->save();
        $post = '/api/student/subscriptions';
        $pending = new Subscription;
        $pending->plan_id = $plan->id;
        $pending->starts_at = $pending->ends_at = now();
        $pending->auto_renew = false;
        $pending->status = 'pending';
        $student->subscriptions()->save($pending);
        $id = $pending->id;
        $this->actingAs($student, 'student');
        $this->postJson($post, ['plan_id' => $plan->id])->assertStatus(409);
        $queue = '/api/admin/subscription-requests';
        $decision = ['decision' => 'activate'];
        $this->patchJson($queue.'/'.$id, $decision)->assertForbidden();
        $admin = new Admin(['name' => 'Admin']);
        $admin->email = 'admin@example.com';
        $admin->password = 'password123';
        $admin->save();
        Auth::forgetGuards();
        $this->actingAs($admin, 'admin')->getJson($queue)->assertJsonPath('data.total', 1);
        $this->patchJson($queue.'/'.$id, $decision)->assertOk()->assertJsonPath('data.status', 'active');
        $this->patchJson($queue.'/'.$id, $decision)->assertStatus(409);
        $this->assertDatabaseCount('payments', 0);
        $this->assertDatabaseHas('subscriptions', ['user_id' => $student->id, 'status' => 'active', 'auto_renew' => false]);
    }

    public function test_setup_can_run_twice_and_preserves_placement_content(): void
    {
        $this->seed();
        $id = Quiz::where('type', 'placement')->sole()->id;
        $this->seed();
        $this->assertSame($id, Quiz::where('type', 'placement')->sole()->id);
        $this->assertDatabaseCount('levels', 3);
        $this->assertDatabaseCount('questions', 15);
    }

    public function test_custom_level_with_soft_deleted_students_is_still_in_use(): void
    {
        $level = Level::create(['name' => 'Custom', 'sort_order' => 4]);
        User::factory()->create(['level_id' => $level->id])->delete();
        $admin = new Admin(['name' => 'Admin']);
        $admin->email = 'levels@example.com';
        $admin->password = 'password123';
        $admin->save();
        $this->actingAs($admin, 'admin')->deleteJson('/api/admin/levels/'.$level->id)->assertStatus(409);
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
        $instructor = new Instructor(['name' => 'Teacher', 'phone' => '123']);
        $instructor->email = $email;
        $instructor->password = 'password123';
        $instructor->status = 'active';
        $instructor->save();
        $application = $instructor->application()->create(['specialization' => 'Arabic', 'qualification' => 'Degree', 'cv' => 'cv.pdf', 'certificates' => []]);
        $application->approval_status = 'approved';
        $application->save();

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

    private function subscribe(User $student): Subscription
    {
        $plan = new SubscriptionPlan(['name' => 'Monthly', 'billing_cycle' => 'monthly']);
        $plan->price = '10.00';
        $plan->save();
        $subscription = new Subscription;
        $subscription->plan_id = $plan->id;
        $subscription->starts_at = now()->subDay();
        $subscription->ends_at = now()->addMonth();
        $subscription->status = 'active';
        $student->subscriptions()->save($subscription);

        return $subscription;
    }

    public function test_subscription_and_level_gate_preserves_public_previews(): void
    {
        $advanced = Level::create(['name' => 'Advanced', 'sort_order' => 3]);
        $beginner = Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        $category = Category::create(['name' => 'Grammar', 'image' => 'grammar.jpg']);
        $owner = $this->instructor('teacher@example.test');
        $course = $this->course($owner, $category, $advanced, 'Grammar', 'published');
        $easy = $this->course($owner, $category, $beginner, 'Basics', 'published');
        $this->addLesson($course);
        $this->addLesson($easy);
        $url = '/api/student/courses/'.$course->id.'/enroll';
        $this->getJson('/api/courses/'.$course->id)->assertOk();
        $student = User::factory()->create(['level_id' => $beginner->id])->refresh();
        $this->actingAs($student, 'student')->postJson($url)->assertForbidden();
        $subscription = $this->subscribe($student);
        $this->postJson($url)->assertForbidden();
        $student->level_id = $advanced->id;
        $student->save();
        $student->refresh();
        $subscription->status = 'trialing';
        $subscription->trial_starts_at = now()->subDays(2);
        $subscription->trial_ends_at = now()->subMinute();
        $subscription->save();
        $this->postJson($url)->assertForbidden();
        $subscription->trial_ends_at = now()->addDay();
        $subscription->save();
        $this->postJson($url)->assertCreated();
        $this->postJson('/api/student/courses/'.$easy->id.'/enroll')->assertCreated();
        $subscription->status = 'expired';
        $subscription->save();
        $this->getJson('/api/student/courses/'.$course->id.'/quizzes')->assertForbidden();
        $this->getJson('/api/courses/'.$course->id)->assertOk();
        $subscription->status = 'active';
        $subscription->save();
        $this->getJson('/api/student/courses/'.$course->id.'/quizzes')->assertOk();
    }

    public function test_archiving_and_renewal_preserve_study_history(): void
    {
        $level = Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        $teacher = $this->instructor('teacher@example.test');
        $course = $this->course($teacher, Category::create(['name' => 'Grammar', 'image' => 'test.png']), $level, 'Grammar', 'published');
        foreach ([1, 2] as $order) {
            $lessons[$order] = $course->lessons()->create(['title' => 'Lesson '.$order, 'video_url' => 'private', 'sort_order' => $order, 'duration_seconds' => 60]);
        }
        $student = User::factory()->create(['level_id' => $level->id])->refresh();
        $subscription = $this->subscribe($student);
        $manage = '/api/instructor/courses/'.$course->id;
        $base = '/api/student/courses/'.$course->id;
        $public = '/api/courses/'.$course->id;
        $video = $public.'/lessons/'.$lessons[2]->id;
        $this->actingAs($student, 'student')->patchJson($manage.'/archive')->assertForbidden();
        $id = $this->postJson($base.'/enroll')->assertCreated()->json('data.id');
        $progress = '/api/student/enrollments/'.$id.'/lessons/';
        $this->getJson($video)->assertForbidden();
        $this->postJson($progress.$lessons[2]->id.'/complete')->assertForbidden();
        $this->postJson($progress.$lessons[1]->id.'/complete')->assertOk();
        foreach (['course', 'lesson', 'exercise'] as $type) {
            $quiz = new Quiz(['title' => $type]);
            $quiz->type = $type;
            $quiz->status = 'published';
            if ($type === 'course') {
                $quiz->course_id = $course->id;
            } else {
                $quiz->lesson_id = $lessons[2]->id;
            }
            $quiz->save();
            $answers = [];
            $count = match ($type) {
                'course' => 10,'lesson' => 5,default => 1
            };
            for ($number = 1; $number <= $count; $number++) {
                $answers[] = ['question_id' => $this->question($quiz, $number)->id, 'value' => 'A'];
            }
            $assessments[$base.'/quizzes/'.$quiz->id] = ['answers' => $answers];
        }
        $exam = array_key_first($assessments);
        $this->postJson($exam.'/submit', $assessments[$exam])->assertCreated();
        Auth::forgetGuards();
        $this->actingAs($teacher, 'instructor')->patchJson($manage.'/archive')->assertJsonPath('data.status', 'archived');
        $this->getJson('/api/courses')->assertJsonPath('data.total', 0);
        $this->getJson('/api/instructor/courses?status=archived')->assertJsonPath('data.total', 1);
        $this->assertDatabaseCount('enrollments', 1);
        $this->assertDatabaseCount('lessons', 2);
        $this->assertDatabaseCount('progress', 1);
        $this->assertDatabaseCount('questions', 16);
        $this->assertDatabaseCount('quizzes', 3);
        $this->assertDatabaseCount('quiz_attempts', 1);
        Auth::forgetGuards();
        $this->getJson('/api/courses')->assertJsonPath('data.total', 0);
        $this->getJson($public)->assertNotFound();
        $new = User::factory()->create(['level_id' => $level->id])->refresh();
        $this->subscribe($new);
        $this->actingAs($new, 'student')->postJson($base.'/enroll')->assertNotFound();
        $this->getJson($video)->assertForbidden();
        Auth::forgetGuards();
        $this->actingAs($student, 'student')->getJson('/api/student/enrollments')->assertJsonPath('data.data.0.course.status', 'archived');
        $this->getJson($public)->assertOk();
        $this->getJson($public.'/lessons')->assertOk();
        $this->getJson($video)->assertOk();
        $subscription->ends_at = now()->subSecond();
        $subscription->save();
        $this->getJson($video)->assertForbidden();
        $this->getJson($exam)->assertForbidden();
        $this->postJson($exam.'/submit', $assessments[$exam])->assertForbidden();
        $this->postJson($progress.$lessons[2]->id.'/complete')->assertForbidden();
        $this->assertDatabaseCount('progress', 1);
        $subscription->ends_at = now()->addMonth();
        $subscription->save();
        $this->getJson($video)->assertOk();
        $this->getJson($base.'/quizzes')->assertJsonPath('data.total', 3);
        foreach ($assessments as $url => $submission) {
            $this->getJson($url)->assertOk()->assertDontSee('correct_answer');
            $this->postJson($url.'/submit', $submission)->assertCreated()->assertJsonPath('data.score', '100.00');
        }
        $this->postJson($progress.$lessons[2]->id.'/complete')->assertJsonPath('data.status', 'completed');
        Auth::forgetGuards();
        $this->actingAs($teacher, 'instructor')->patchJson($manage.'/publish')->assertJsonPath('data.status', 'published');
        Auth::forgetGuards();
        $this->getJson('/api/courses')->assertJsonPath('data.total', 1);
        $this->assertDatabaseCount('progress', 2);
        $this->assertDatabaseCount('quiz_attempts', 4);
        $this->actingAs($new, 'student')->postJson($base.'/enroll')->assertCreated();
    }
}
