<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Course;
use App\Models\Instructor;
use App\Models\InstructorEarning;
use App\Models\Level;
use App\Models\Quiz;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class InstructorTest extends TestCase
{
    use RefreshDatabase;

    private Instructor $owner;

    protected function setUp(): void
    {
        parent::setUp();
        Http::preventStrayRequests();
        Storage::fake('local');
        Storage::fake('public');
        $this->owner = $this->teacher();
        $this->actingAs($this->owner, 'instructor');
    }

    private function teacher(): Instructor
    {
        $teacher = new Instructor(['name' => 'Teacher']);
        $teacher->email = fake()->unique()->safeEmail();
        $teacher->password = 'password123';
        $teacher->save();

        return $teacher->refresh();
    }

    private function approve(): void
    {
        $app = $this->owner->application()->create(['specialization' => 'Arabic', 'qualification' => 'BA', 'cv' => 'test.pdf', 'certificates' => []]);
        $app->approval_status = 'approved';
        $app->save();
        $this->owner->unsetRelation('application');
    }

    private function course(?Instructor $owner = null): Course
    {
        $course = ($owner ?? $this->owner)->courses()->make(['title' => 'A', 'description' => 'Arabic', 'thumbnail' => 't.jpg']);
        $course->category_id = Category::firstOrCreate(['name' => 'Language'], ['image' => 'cat.png'])->id;
        $course->level_id = Level::firstOrCreate(['name' => 'Beginner'], ['sort_order' => 1])->id;
        $course->save();

        return $course;
    }

    private function files(): array
    {
        return ['specialization' => 'Arabic', 'experience_years' => 2, 'qualification' => 'BA', 'cv' => UploadedFile::fake()->create('cv.pdf', 10, 'application/pdf'), 'certificates' => [UploadedFile::fake()->create('a.pdf', 10, 'application/pdf')]];
    }

    public function test_authoring_drafts_are_private_and_reject_stale_updates(): void
    {
        $this->approve();
        $url = '/api/instructor/drafts/course:new';
        $this->getJson($url)->assertOk()->assertJsonPath('data.version', 0);
        $this->putJson($url, ['version' => 0, 'values' => ['title' => 'Saved draft']])
            ->assertOk()->assertJsonPath('data.version', 1);
        $this->putJson($url, ['version' => 0, 'values' => ['title' => 'Stale tab']])->assertConflict();
        $this->putJson($url, ['version' => 1, 'values' => ['password' => 'Not a draft field']])->assertUnprocessable();

        $other = $this->teacher();
        $application = $other->application()->create(['specialization' => 'Arabic', 'qualification' => 'BA', 'cv' => 'test.pdf', 'certificates' => []]);
        $application->approval_status = 'approved';
        $application->save();
        Auth::forgetGuards();
        $this->actingAs($other, 'instructor')->getJson($url)
            ->assertOk()->assertJsonPath('data.values', null);
        Auth::forgetGuards();
        $this->actingAs($this->owner, 'instructor')->getJson($url)
            ->assertOk()->assertJsonPath('data.values.title', 'Saved draft');
        $this->putJson($url, ['version' => 1, 'values' => null])->assertOk()->assertJsonPath('data.version', 2);
        $this->getJson($url)->assertOk()->assertJsonPath('data.values', null);
    }

    public function test_application_documents_and_resubmission(): void
    {
        $url = '/api/instructor/application';
        $this->getJson($url)->assertJsonPath('data.approval_status', 'incomplete');
        $this->postJson($url, $this->files() + ['approval_status' => 'approved'])->assertUnprocessable();
        $this->postJson($url, array_replace($this->files(), ['cv' => UploadedFile::fake()->create('bad.txt', 2, 'text/plain')]))->assertUnprocessable();
        $this->postJson($url, $this->files())->assertCreated()->assertJsonMissingPath('data.cv');
        $this->postJson($url, $this->files())->assertStatus(409);
        $this->owner->refresh();
        $this->getJson($url.'/documents/cv')->assertDownload();
        $this->getJson('/api/instructor/dashboard')->assertForbidden();
        $app = $this->owner->application;
        $app->approval_status = 'rejected';
        $app->rejection_reason = 'Edit';
        $app->reviewed_at = now();
        $app->save();
        $this->patchJson($url, ['experience_years' => 4])->assertOk();
        $this->postJson($url.'/resubmit')->assertJsonPath('data.approval_status', 'pending')->assertJsonPath('data.reviewed_at', null)->assertJsonPath('data.rejection_reason', null);
        $this->assertDatabaseCount('instructor_applications', 1);
        Auth::forgetGuards();
        $this->actingAs($this->teacher(), 'instructor')->getJson($url.'/documents/cv')->assertNotFound();
    }

    public function test_bypass_is_local_only_and_suspension_always_wins(): void
    {
        config(['instructor.approval_required' => false]);
        $url = '/api/instructor/dashboard';
        $this->getJson($url)->assertForbidden();
        $this->app['env'] = 'local';
        try {
            $this->getJson($url)->assertOk();
            $this->assertDatabaseCount('instructor_applications', 0);
            $this->owner->status = 'suspended';
            $this->owner->save();
            $this->getJson($url)->assertForbidden();
        } finally {
            $this->app['env'] = 'testing';
        }
        $this->withHeader('Origin', 'http://localhost:5173')->postJson('/api/instructor/logout')->assertNoContent();
    }

    public function test_google_requires_state_and_verified_profile(): void
    {
        Auth::forgetGuards();
        config(['services.google' => ['client_id' => 'test', 'client_secret' => 'mock', 'frontend' => 'http://localhost:5173', 'redirect_uri' => 'http://localhost/api/instructor/google/callback']]);
        $url = '/api/instructor/google/';
        $this->getJson($url.'callback?state=bad&code=abc')->assertForbidden();
        Http::fake(['oauth2.googleapis.com/*' => Http::response(['access_token' => 'test']), 'openidconnect.googleapis.com/*' => Http::sequence()->push(['email_verified' => false])->push(['sub' => '123', 'email_verified' => true, 'email' => 'google@example.org', 'name' => 'Teacher'])]);
        foreach ([403, 302] as $status) {
            $response = $this->get($url.'redirect')->assertRedirect();
            parse_str(parse_url($response->headers->get('Location'), PHP_URL_QUERY), $query);
            $this->get($url.'callback?code=abc&state='.$query['state'])->assertStatus($status);
        }
        $this->assertAuthenticated('instructor');
        $this->assertDatabaseHas('instructors', ['google_id' => '123']);
    }

    public function test_ownership_and_academic_isolation(): void
    {
        $this->approve();
        $mine = $this->course();
        $other = $this->course($this->teacher());
        $lesson = $other->lessons()->create(['title' => 'foreign', 'video_url' => 'x', 'duration_seconds' => 60, 'sort_order' => 1]);
        $quiz = $other->quizzes()->make(['title' => 'foreign']);
        $quiz->type = 'course';
        $quiz->save();
        $student = User::factory()->create();
        $other->users()->attach($student);
        $base = '/api/instructor/courses/'.$mine->id;
        $this->getJson('/api/instructor/courses/'.$other->id)->assertForbidden();
        $this->getJson($base.'/lessons/'.$lesson->id)->assertNotFound();
        $this->getJson($base.'/quizzes/'.$quiz->id)->assertNotFound();
        $this->getJson('/api/instructor/students/'.$student->id)->assertNotFound();
        $this->getJson('/api/instructor/students')->assertJsonPath('data.total', 0);
        $mine->users()->attach($student);
        $this->getJson('/api/instructor/students/'.$student->id)->assertOk()->assertJsonCount(1, 'data.courses')->assertDontSee($student->email);
        $this->getJson('/api/instructor/reports')->assertOk();
        $this->getJson('/api/instructor/reports/export')->assertDownload();
        $this->getJson('/api/instructor/reviews')->assertOk();
    }

    public function test_lesson_order_and_assessment_counts(): void
    {
        $this->approve();
        $base = '/api/instructor/courses/'.$this->course()->id;
        $data = ['title' => 'Intro', 'duration_seconds' => 60];
        $this->postJson($base.'/lessons', $data + ['video_url' => 'https://youtube.com.fake.test/watch?v=abcdefghijk'])->assertUnprocessable();
        $ids = [];
        foreach (['https://youtu.be/abcdefghijk', 'https://youtube.com/shorts/abcdefghijk'] as $url) {
            $ids[] = $this->postJson($base.'/lessons', $data + ['video_url' => $url])->assertCreated()->assertJsonPath('data.video_id', 'abcdefghijk')->json('data.id');
        }
        $this->patchJson($base.'/lessons/reorder', ['ids' => array_reverse($ids)])->assertOk()->assertJsonPath('data.0.id', $ids[1]);
        foreach (['course' => 10, 'lesson' => 5, 'exercise' => 1] as $type => $count) {
            $payload = ['title' => 'Test', 'type' => $type];
            if ($type !== 'course') {
                $payload['lesson_id'] = $ids[0];
            }
            $id = $this->postJson($base.'/quizzes', $payload)->assertCreated()->json('data.id');
            $url = $base.'/quizzes/'.$id;
            $this->patchJson($url, ['status' => 'published'])->assertStatus(409);
            for ($i = 1; $i <= $count; $i++) {
                $question = $this->postJson($url.'/questions', ['question_text' => 'Yes?', 'question_type' => 'true_false', 'correct_answer' => ['value' => 'true']])->assertCreated()->json('data.id');
                if ($i === $count - 1) {
                    $this->patchJson($url, ['status' => 'published'])->assertStatus(409);
                }
            }
            if (isset($previous)) {
                $this->deleteJson($url.'/questions/'.$previous)->assertNotFound();
            }
            $previous = $question;
            $this->patchJson($url, ['status' => 'published'])->assertOk();
        }
        $this->getJson('/api/instructor/dashboard')->assertJsonPath('data.total_quizzes', 3);
    }

    public function test_withdrawal_reservations_and_notification_ownership(): void
    {
        $this->approve();
        $earning = new InstructorEarning;
        $earning->amount = '100.00';
        $earning->period_month = now()->startOfMonth();
        $earning->status = 'available';
        $this->owner->instructorEarnings()->save($earning);
        $url = '/api/instructor/withdrawals';
        $this->postJson($url, ['amount' => '60.01'])->assertCreated();
        $this->postJson($url, ['amount' => 40])->assertUnprocessable();
        $this->owner->withdrawals()->update(['status' => 'approved']);
        $this->postJson($url, ['amount' => 40])->assertUnprocessable();
        $this->getJson('/api/instructor/earnings')->assertJsonPath('data.available_balance', '39.99');
        foreach ([$this->teacher(), $this->owner] as $teacher) {
            $item = $teacher->notifications()->create(['id' => (string) Str::uuid(), 'type' => 'test', 'data' => ['title' => 'test']]);
            $this->patchJson('/api/instructor/notifications/'.$item->id.'/read')->assertStatus($teacher === $this->owner ? 200 : 404);
        }
    }

    public function test_ai_preview_requires_confirmation(): void
    {
        $this->approve();
        $course = $this->course();
        config(['services.gemini.key' => 'test', 'services.gemini.model' => 'test']);
        $items = [['question_type' => 'true_false', 'question_text' => 'True?', 'correct_answer' => ['value' => 'true']]];
        Http::fake(['generativelanguage.googleapis.com/*' => Http::response(['candidates' => [['content' => ['parts' => [['text' => json_encode(['questions' => $items])]]]]]])]);
        $this->postJson('/api/instructor/ai/preview', ['task' => 'quiz', 'course_id' => $course->id, 'count' => 1, 'content' => 'Arabic reading transcript'])->assertOk();
        $this->assertDatabaseCount('questions', 0);
        $base = '/api/instructor/courses/'.$course->id.'/quizzes';
        $id = $this->postJson($base, ['title' => 'Draft'])->json('data.id');
        $this->postJson($base.'/'.$id.'/ai/confirm', ['confirmed' => true, 'questions' => $items])->assertCreated();
        $this->assertDatabaseCount('questions', 1);
    }

    public function test_profile_and_course_use_uploaded_images_and_owner(): void
    {
        $this->approve();
        $image = fn () => UploadedFile::fake()->createWithContent('photo.png', base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/hBgAAAAASUVORK5CYII='));
        $path = $this->patchJson('/api/instructor/me', ['image' => $image()])->assertOk()->json('data.image');
        Storage::disk('public')->assertExists($path);
        $course = $this->course();
        $this->postJson('/api/instructor/courses', ['title' => 'Test', 'description' => 'Demo', 'category_id' => $course->category_id, 'level_id' => $course->level_id, 'thumbnail' => $image()])->assertCreated()->assertJsonPath('data.instructor_id', $this->owner->id);
    }

    public function test_registration_rejects_existing_student_email(): void
    {
        $user = User::factory()->create();
        $this->postJson('/api/register/instructor', ['email' => $user->email, 'name' => 'Demo', 'password' => 'password123', 'password_confirmation' => 'password123'])->assertUnprocessable()->assertJsonValidationErrors('email');
    }

    public function test_unsupported_grading_stays_draft_and_attempts_lock_edits(): void
    {
        $this->approve();
        $base = '/api/instructor/courses/'.$this->course()->id;
        $lesson = $this->postJson($base.'/lessons', ['title' => 'Lesson', 'video_url' => 'https://www.youtube.com/embed/abcdefghijk', 'duration_seconds' => 60])->assertCreated()->json('data.id');
        $id = $this->postJson($base.'/quizzes', ['title' => 'Draft', 'type' => 'exercise', 'lesson_id' => $lesson])->assertCreated()->json('data.id');
        $url = $base.'/quizzes/'.$id;
        $this->postJson($url.'/questions', ['question_type' => 'fill_blank', 'question_text' => 'Say ____', 'correct_answer' => ['value' => 'Hello']])->assertCreated();
        $this->patchJson($url, ['status' => 'published'])->assertStatus(409);
        $quiz = Quiz::findOrFail($id);
        $this->assertSame('draft', $quiz->status);
        $attempt = $quiz->quizAttempts()->make();
        $attempt->user_id = User::factory()->create()->id;
        $attempt->submitted_at = now();
        $attempt->save();
        $this->patchJson($url, ['title' => 'Modified'])->assertStatus(409);
        $this->deleteJson($url)->assertStatus(409);
    }

    public function test_question_reorder_and_private_upload_cleanup(): void
    {
        $url = '/api/instructor/application';
        $this->postJson($url, $this->files())->assertCreated();
        $this->postJson($url, $this->files())->assertStatus(409);
        $this->assertCount(2, Storage::disk('local')->allFiles());
        $this->owner->application()->update(['approval_status' => 'approved']);
        $this->owner->refresh();
        $base = '/api/instructor/courses/'.$this->course()->id.'/quizzes';
        $id = $this->postJson($base, ['title' => 'Questions'])->assertCreated()->json('data.id');
        $questions = $base.'/'.$id.'/questions';
        foreach (['One', 'Two'] as $text) {
            $ids[] = $this->postJson($questions, ['question_type' => 'true_false', 'question_text' => $text, 'correct_answer' => ['value' => 'true']])->assertCreated()->json('data.id');
        }
        $this->patchJson($questions.'/reorder', ['ids' => [$ids[1], 999]])->assertUnprocessable();
        $this->patchJson($questions.'/reorder', ['ids' => array_reverse($ids)])->assertOk()->assertJsonPath('data.0.id', $ids[1]);
        $this->getJson($base.'/'.$id)->assertJsonPath('data.questions.0.correct_answer.value', 'true');
    }

    public function test_local_preview_never_grants_another_teacher_access(): void
    {
        config(['instructor.approval_required' => false]);
        $mine = $this->course();
        $other = $this->course($this->teacher());
        $url = '/api/courses/'.$mine->id;
        try {
            $this->app['env'] = 'production';
            $this->getJson('/api/instructor/dashboard')->assertForbidden();
            $this->getJson($url)->assertNotFound();
            $this->app['env'] = 'local';
            $this->getJson('/api/instructor/me')->assertJsonPath('data.can_access_dashboard', true)->assertJsonPath('data.approval_status', 'incomplete');
            $this->getJson($url)->assertOk();
            $this->getJson($url.'/lessons')->assertOk();
            $this->getJson('/api/courses/'.$other->id)->assertNotFound();
            $this->getJson('/api/instructor/courses/'.$other->id)->assertForbidden();
            $this->owner->status = 'suspended';
            $this->getJson($url)->assertNotFound();
        } finally {
            $this->app['env'] = 'testing';
        }
    }

    public function test_google_rejects_email_linking_and_replayed_state(): void
    {
        Auth::forgetGuards();
        $credentials = ['email' => $this->owner->email, 'name' => 'Student', 'password' => 'password123', 'password_confirmation' => 'password123'];
        $this->postJson('/api/register/student', $credentials)->assertJsonValidationErrors('email');
        config(['services.google' => ['client_id' => 'mock', 'client_secret' => 'mock', 'redirect_uri' => 'http://localhost/callback', 'frontend' => 'http://localhost:5173']]);
        Http::fake(['oauth2.googleapis.com/*' => Http::response(['access_token' => 'fake']), 'openidconnect.googleapis.com/*' => Http::response(['name' => 'Other', 'email_verified' => true, 'sub' => 'different', 'email' => $this->owner->email])]);
        $url = '/api/instructor/google/';
        $redirect = $this->get($url.'redirect');
        parse_str(parse_url($redirect->headers->get('Location'), PHP_URL_QUERY), $query);
        $callback = $url.'callback?code=demo&state='.$query['state'];
        $this->getJson($callback)->assertJsonValidationErrors('email');
        $this->getJson($callback)->assertForbidden();
        $this->assertNull($this->owner->fresh()->google_id);
    }

    public function test_registration_reserves_deleted_emails(): void
    {
        Auth::forgetGuards();
        $credentials = ['email' => $this->owner->email, 'name' => 'Student', 'password' => 'password123', 'password_confirmation' => 'password123'];
        $this->owner->delete();
        $this->postJson('/api/register/student', $credentials)->assertJsonValidationErrors('email');
        $this->postJson('/api/register/instructor', $credentials)->assertJsonValidationErrors('email');
    }

    public function test_course_filters_lifecycle_and_inactive_categories(): void
    {
        $this->approve();
        $course = $this->course();
        $base = '/api/instructor/courses';
        $url = $base.'/'.$course->id;
        $course->category()->update(['status' => 'inactive']);
        $this->postJson($base, ['category_id' => $course->category_id])->assertJsonValidationErrors('category_id');
        $this->patchJson($url, ['category_id' => $course->category_id])->assertJsonValidationErrors('category_id');
        $this->patchJson($url, ['title' => 'New title'])->assertJsonPath('data.title', 'New title');
        $this->getJson($base.'?search=New&status=draft&sort_by=title')->assertOk()->assertJsonPath('data.total', 1);
        $this->patchJson($url.'/publish')->assertStatus(409);
        $lesson = $course->lessons()->create(['title' => 'First', 'duration_seconds' => 60, 'video_url' => 'https://youtu.be/abcdefghijk', 'sort_order' => 1]);
        $this->patchJson($url.'/publish')->assertJsonPath('data.status', 'published');
        $this->deleteJson($url.'/lessons/'.$lesson->id)->assertStatus(409);
        $course->users()->attach(User::factory()->create());
        $this->deleteJson($url)->assertStatus(409);
        $this->patchJson($url.'/archive')->assertJsonPath('data.status', 'archived');
        $unused = $this->course();
        $this->deleteJson($base.'/'.$unused->id)->assertNoContent();
        $this->assertSoftDeleted($unused);
    }

    public function test_youtube_formats_lesson_updates_and_deletion(): void
    {
        $this->approve();
        $base = '/api/instructor/courses/'.$this->course()->id.'/lessons';
        foreach (['youtube.com/watch?v=', 'youtu.be/', 'www.youtube.com/shorts/', 'youtube.com/embed/'] as $host) {
            $data = ['title' => 'Hi', 'duration_seconds' => 15, 'video_url' => 'https://'.$host.'abcdefghijk'];
            $id = $this->postJson($base, $data)->assertCreated()->assertJsonPath('data.embed_url', 'https://www.youtube.com/embed/abcdefghijk')->json('data.id');
        }
        $url = $base.'/'.$id;
        foreach (['https://youtube.com.evil.test/watch?v=abcdefghijk', 'https://youtu.be/too-short', 'https://youtube.com/watch?v[]=abcdefghijk'] as $invalid) {
            $this->patchJson($url, ['video_url' => $invalid])->assertJsonValidationErrors('video_url');
        }
        $this->patchJson($url, ['title' => 'Edited'])->assertOk();
        $this->getJson($url)->assertJsonPath('data.title', 'Edited');
        $this->deleteJson($url)->assertNoContent();
        $this->getJson($base)->assertJsonCount(3, 'data');
    }

    public function test_question_edits_nested_attempt_access_and_quiz_deletion(): void
    {
        $this->approve();
        $course = $this->course();
        $lesson = $course->lessons()->create(['title' => 'Lesson', 'duration_seconds' => 60, 'video_url' => 'https://youtu.be/abcdefghijk', 'sort_order' => 1]);
        $base = '/api/instructor/courses/'.$course->id.'/quizzes';
        $first = $this->postJson($base, ['title' => 'First'])->assertCreated()->json('data.id');
        $this->postJson($base, ['title' => 'Duplicate'])->assertConflict();
        $second = $this->postJson($base, ['title' => 'Second', 'type' => 'lesson', 'lesson_id' => $lesson->id])->assertCreated()->json('data.id');
        $this->postJson($base, ['title' => 'Duplicate lesson', 'type' => 'lesson', 'lesson_id' => $lesson->id])->assertConflict();
        $url = $base.'/'.$first;
        $this->patchJson($url, ['passing_score' => 72, 'max_attempts' => 2, 'time_limit_minutes' => 10])->assertUnprocessable();
        $this->patchJson($url, ['passing_score' => 80])->assertOk()->assertJsonPath('data.passing_score', '80.00')->assertJsonPath('data.max_attempts', null)->assertJsonPath('data.time_limit_minutes', null);
        $id = $this->postJson($url.'/questions', ['question_text' => 'Pick', 'question_type' => 'mcq', 'options' => ['A', 'B'], 'correct_answer' => ['value' => 'A']])->assertCreated()->json('data.id');
        $this->patchJson($url.'/questions/'.$id, ['options' => ['B', 'C']])->assertUnprocessable();
        $this->patchJson($url.'/questions/'.$id, ['points' => 3])->assertJsonPath('data.points', 3);
        $this->deleteJson($url.'/questions/'.$id)->assertNoContent();
        $attempt = Quiz::findOrFail($second)->quizAttempts()->make();
        $attempt->user_id = User::factory()->create()->id;
        $attempt->save();
        $this->getJson($url.'/attempts/'.$attempt->id)->assertNotFound();
        $this->deleteJson($url)->assertNoContent();
        $this->getJson($url)->assertNotFound();
    }

    public function test_grade_adjustment_preserves_attempt_and_audit_history(): void
    {
        $this->approve();
        $course = $this->course();
        $student = User::factory()->create();
        $course->users()->attach($student);
        $base = '/api/instructor/courses/'.$course->id.'/quizzes';
        $quiz = Quiz::findOrFail($this->postJson($base, ['title' => 'Exam'])->assertCreated()->json('data.id'));
        $attempt = $quiz->quizAttempts()->make(['answers' => [['question_id' => 1, 'value' => 'A']]]);
        $attempt->forceFill(['user_id' => $student->id, 'score' => 70, 'is_passed' => false, 'submitted_at' => now()])->save();
        $url = $base.'/'.$quiz->id.'/attempts/'.$attempt->id.'/grade';
        $this->patchJson($url, ['score' => 90])->assertUnprocessable();
        $this->patchJson($url, ['score' => 90, 'reason' => 'Rechecked answer'])->assertOk()->assertJsonPath('data.is_passed', true);
        $this->assertDatabaseHas('quiz_attempt_grade_changes', ['quiz_attempt_id' => $attempt->id, 'previous_score' => 70, 'new_score' => 90, 'reason' => 'Rechecked answer']);
        $this->assertSame($attempt->answers, $attempt->fresh()->answers);
        $this->patchJson($url, ['score' => 75, 'reason' => 'Corrected again'])->assertOk()->assertJsonPath('data.is_passed', false);
        $this->assertDatabaseCount('quiz_attempt_grade_changes', 2);
        $this->deleteJson('/api/instructor/courses/'.$course->id.'/enrollments/'.$course->enrollments()->first()->id)->assertConflict();
    }

    public function test_instructor_enrollment_requires_roster_and_subscription(): void
    {
        $this->approve();
        $existing = $this->course();
        $target = $this->course();
        $target->forceFill(['status' => 'published'])->save();
        $target->lessons()->create(['title' => 'Lesson', 'duration_seconds' => 60, 'video_url' => 'https://youtu.be/abcdefghijk', 'sort_order' => 1]);
        $student = User::factory()->create();
        $existing->users()->attach($student);
        $url = '/api/instructor/courses/'.$target->id.'/enrollments';
        $this->postJson($url, ['student_id' => User::factory()->create()->id])->assertNotFound();
        $this->postJson($url, ['student_id' => $student->id])->assertForbidden();
        $plan = new \App\Models\SubscriptionPlan(['name' => 'Monthly', 'billing_cycle' => 'monthly']);
        $plan->price = 10;
        $plan->save();
        $subscription = new \App\Models\Subscription;
        $subscription->forceFill(['plan_id' => $plan->id, 'starts_at' => now()->subDay(), 'ends_at' => now()->addMonth(), 'status' => 'active']);
        $student->subscriptions()->save($subscription);
        $enrollment = $this->postJson($url, ['student_id' => $student->id])->assertCreated()->json('data.id');
        $this->postJson($url, ['student_id' => $student->id])->assertConflict();
        $this->deleteJson($url.'/'.$enrollment)->assertNoContent();
        $this->assertDatabaseMissing('enrollments', ['id' => $enrollment]);
    }

    public function test_level_exam_requires_completion_and_promotes_only_after_pass(): void
    {
        $this->approve();
        $course = $this->course();
        $course->forceFill(['status' => 'published'])->save();
        $course->lessons()->create(['title' => 'Lesson', 'duration_seconds' => 60, 'video_url' => 'https://youtu.be/abcdefghijk', 'sort_order' => 1]);
        $next = Level::create(['name' => 'Intermediate', 'sort_order' => 2]);
        $student = User::factory()->create(['level_id' => $course->level_id])->refresh();
        $course->users()->attach($student);
        $quiz = new Quiz(['title' => 'Level exam']);
        $quiz->forceFill(['type' => 'level', 'level_id' => $course->level_id, 'status' => 'published', 'passing_score' => 80])->save();
        $question = $quiz->questions()->make(['question_text' => 'Pick A', 'question_type' => 'mcq', 'options' => ['A', 'B'], 'sort_order' => 1]);
        $question->forceFill(['correct_answer' => ['value' => 'A'], 'points' => 1])->save();
        Auth::forgetGuards();
        $this->actingAs($student, 'student');
        $url = '/api/student/level-exam';
        $this->getJson($url)->assertOk()->assertJsonPath('data.reason', 'courses');
        $course->enrollments()->where('user_id', $student->id)->update(['status' => 'completed']);
        $this->getJson($url)->assertJsonPath('data.reason', 'subscription');
        $plan = new \App\Models\SubscriptionPlan(['name' => 'Monthly', 'billing_cycle' => 'monthly']);
        $plan->price = 10;
        $plan->save();
        $subscription = new \App\Models\Subscription;
        $subscription->forceFill(['plan_id' => $plan->id, 'starts_at' => now()->subDay(), 'ends_at' => now()->addMonth(), 'status' => 'active']);
        $student->subscriptions()->save($subscription);
        $this->getJson($url)->assertJsonPath('data.eligible', true)->assertJsonMissingPath('data.exam.questions.0.correct_answer');
        $payload = ['quiz_id' => $quiz->id, 'answers' => [['question_id' => $question->id, 'value' => 'B']]];
        $this->postJson($url.'/submit', $payload)->assertCreated()->assertJsonPath('data.is_passed', false);
        $this->assertEquals($course->level_id, $student->fresh()->level_id);
        $payload['answers'][0]['value'] = 'A';
        $this->postJson($url.'/submit', $payload)->assertCreated()->assertJsonPath('data.is_passed', true);
        $this->assertEquals($next->id, $student->fresh()->level_id);
        $this->assertDatabaseCount('quiz_attempts', 2);
    }

    public function test_dashboard_cohorts_dates_and_csv_isolation(): void
    {
        $this->approve();
        $this->getJson('/api/instructor/dashboard')->assertOk()->assertJsonPath('data.total_courses', 0)->assertJsonPath('data.student_progress.percentage', 0);
        $student = User::factory()->create();
        $first = $this->course();
        $first->update(['title' => '=SUM(1)']);
        $first->users()->attach($student, ['enrolled_at' => '2026-02-02 10:00:00', 'status' => 'completed']);
        $this->course()->users()->attach($student, ['enrolled_at' => '2026-03-02 10:00:00']);
        $this->course($this->teacher())->update(['title' => 'Private title']);
        $this->getJson('/api/instructor/dashboard')->assertJsonPath('data.enrolled_students', 1)->assertJsonPath('data.course_completion_rate', 50);
        $this->getJson('/api/instructor/reports?date_from=2026-02-01&date_to=2026-02-28')->assertOk()->assertJsonPath('data.course_completion_rate', 100);
        $csv = $this->getJson('/api/instructor/reports/export')->assertDownload()->streamedContent();
        $this->assertStringContainsString("'=SUM(1)", $csv);
        $this->assertStringNotContainsString('Private title', $csv);
    }

    public function test_paid_earnings_are_not_deducted_twice_and_currency_is_isolated(): void
    {
        $this->approve();
        foreach ([['paid', '20.00', 'USD'], ['available', '40.29', 'USD'], ['available', '70.00', 'EUR']] as $i => [$status,$amount,$currency]) {
            $earning = new InstructorEarning;
            $earning->period_month = now()->startOfMonth()->subMonths($i);
            $earning->status = $status;
            $earning->amount = $amount;
            $earning->currency = $currency;
            $this->owner->instructorEarnings()->save($earning);
        }
        foreach (['paid' => '20.00', 'pending' => '0.11', 'approved' => '0.12', 'rejected' => '18.00'] as $status => $amount) {
            $withdrawal = $this->owner->withdrawals()->make();
            $withdrawal->status = $status;
            $withdrawal->amount = $amount;
            $withdrawal->save();
        }
        $this->getJson('/api/instructor/earnings')->assertJsonPath('data.available_balance', '40.06')->assertJsonPath('data.monthly_earnings', 20);
        $this->getJson('/api/instructor/earnings?currency=EUR')->assertJsonPath('data.available_balance', '70.00');
        foreach (['0', '-1', '40.07', '0.001'] as $amount) {
            $this->postJson('/api/instructor/withdrawals', compact('amount'))->assertUnprocessable();
        }
        $this->postJson('/api/instructor/withdrawals', ['amount' => '40.06'])->assertCreated();
        $this->getJson('/api/instructor/earnings')->assertJsonPath('data.available_balance', '0.00');
    }

    public function test_document_replacement_and_private_paths(): void
    {
        $url = '/api/instructor/application';
        $this->postJson($url, $this->files())->assertCreated();
        $app = $this->owner->application()->firstOrFail();
        $old = $app->cv;
        $app->approval_status = 'rejected';
        $app->save();
        $this->patchJson($url, ['cv' => UploadedFile::fake()->create('new.pdf', 20, 'application/pdf')])->assertOk()->assertJsonMissingPath('data.cv');
        Storage::disk('local')->assertMissing($old);
        Storage::disk('local')->assertExists($app->refresh()->cv);
        Storage::disk('public')->assertMissing($app->cv);
        $this->postJson($url.'/resubmit', ['approval_status' => 'approved'])->assertUnprocessable();
        $this->getJson($url.'/documents/certificates/0')->assertDownload();
    }

    public function test_google_and_instructor_registration_have_separate_limits(): void
    {
        Auth::forgetGuards();
        config(['services.google.client_id' => 'test', 'services.google.client_secret' => 'mock', 'services.google.redirect_uri' => 'http://localhost/callback']);
        for ($i = 0; $i < 5; $i++) {
            $this->get('/api/instructor/google/redirect')->assertRedirect();
            $this->postJson('/api/register/instructor', [])->assertJsonValidationErrors('email');
        }
        $this->postJson('/api/register/instructor', [])->assertStatus(429)->assertHeader('Retry-After');
    }

    public function test_ai_feedback_uses_only_owned_academic_metrics(): void
    {
        $this->approve();
        $course = $this->course();
        $student = User::factory()->create();
        $course->users()->attach($student);
        config(['services.gemini.key' => 'testing', 'services.gemini.model' => 'mock']);
        Http::fake(['generativelanguage.googleapis.com/*' => Http::response(['candidates' => [['content' => ['parts' => [['text' => '{"text":"Review greetings"}']]]]]])]);
        $url = '/api/instructor/ai/preview';
        foreach (['feedback', 'student-insights', 'course-insights'] as $task) {
            $this->postJson($url, ['task' => $task, 'student_id' => $student->id, 'course_id' => $course->id])->assertJsonPath('data.text', 'Review greetings');
        }
        Http::assertSentCount(3);
        Http::assertNotSent(fn ($request) => str_contains($request->body(), $student->email) || str_contains($request->body(), 'student_id'));
        config(['services.gemini.key' => null]);
        $this->postJson($url, ['task' => 'course-insights', 'course_id' => $course->id])->assertStatus(503);
        Http::assertSentCount(3);
    }

    public function test_invalid_ai_output_and_unconfirmed_questions_are_not_saved(): void
    {
        $this->approve();
        $course = $this->course();
        config(['services.gemini.key' => 'testing', 'services.gemini.model' => 'mock']);
        Http::fake(['generativelanguage.googleapis.com/*' => Http::response(['candidates' => [['content' => ['parts' => [['text' => 'not json']]]]]])]);
        $this->postJson('/api/instructor/ai/preview', ['task' => 'exercise', 'content' => 'Reading lesson transcript', 'course_id' => $course->id])->assertStatus(502);
        $base = '/api/instructor/courses/'.$course->id.'/quizzes';
        $id = $this->postJson($base, ['title' => 'Draft'])->json('data.id');
        $this->postJson($base.'/'.$id.'/ai/confirm', ['questions' => [['question_type' => 'true_false']]])->assertJsonValidationErrors('confirmed');
        $this->assertDatabaseCount('questions', 0);
    }

    public function test_only_owner_can_publish_or_archive_and_generic_writes_reject_status(): void
    {
        $this->approve();
        $base = '/api/instructor/courses';
        $course = $this->course();
        $mine = $base.'/'.$course->id;
        $foreign = $base.'/'.$this->course($this->teacher())->id;
        $this->postJson($base, ['status' => 'published'])->assertJsonValidationErrors('status');
        $this->putJson($mine, ['status' => 'published'])->assertJsonValidationErrors('status');
        $this->patchJson($mine, ['status' => 'archived'])->assertJsonValidationErrors('status');
        $this->assertSame('draft', $course->refresh()->status);
        $this->putJson($mine, ['title' => 'Edit'])->assertOk();
        foreach (['publish', 'archive'] as $action) {
            $this->patchJson($foreign.'/'.$action)->assertForbidden();
        }
        $this->owner->status = 'suspended';
        $this->owner->save();
        $this->patchJson($mine.'/publish')->assertForbidden();
        $this->patchJson($mine.'/archive')->assertForbidden();
    }

    public function test_foreign_withdrawals_reviews_and_reports_are_not_visible(): void
    {
        $this->approve();
        $foreign = $this->teacher();
        $course = $this->course($foreign);
        $withdrawal = $foreign->withdrawals()->make();
        $withdrawal->amount = 10;
        $withdrawal->save();
        $review = $course->reviews()->make(['course_rating' => 5, 'instructor_rating' => 5, 'comment' => 'Private feedback']);
        $review->user_id = User::factory()->create()->id;
        $review->save();
        $this->getJson('/api/instructor/withdrawals/'.$withdrawal->id)->assertNotFound();
        $this->getJson('/api/instructor/reviews?course_id='.$course->id)->assertJsonPath('data.reviews.total', 0);
        $this->getJson('/api/instructor/reports?course_id='.$course->id)->assertJsonCount(0, 'data.course_performance');
        $this->getJson('/api/instructor/earnings')->assertJsonPath('data.pending_withdrawals', 0);
    }

    public function test_existing_google_subject_signs_in_without_duplicate_account(): void
    {
        Auth::forgetGuards();
        $this->owner->google_id = 'existing';
        $this->owner->save();
        config(['services.google' => ['client_id' => 'test', 'client_secret' => 'mock', 'frontend' => 'http://localhost:5173', 'redirect_uri' => 'http://localhost/api/instructor/google/callback']]);
        Http::fake([
            'oauth2.googleapis.com/*' => Http::response(['access_token' => 'fake']),
            'openidconnect.googleapis.com/*' => Http::response(['email_verified' => true, 'sub' => 'existing', 'name' => 'Teacher', 'email' => $this->owner->email])]);
        $base = '/api/instructor/google/';
        $response = $this->get($base.'redirect')->assertRedirect();
        parse_str(parse_url($response->headers->get('Location'), PHP_URL_QUERY), $query);
        $this->get($base.'callback?code=demo&state='.$query['state'])->assertRedirect('http://localhost:5173');
        $this->assertAuthenticatedAs($this->owner, 'instructor');
        $this->assertDatabaseCount('instructors', 1);
    }
}
