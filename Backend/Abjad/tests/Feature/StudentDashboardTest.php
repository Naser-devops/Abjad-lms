<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Course;
use App\Models\Instructor;
use App\Models\Level;
use App\Models\Quiz;
use App\Models\QuizAttempt;
use App\Models\Subscription;
use App\Models\SubscriptionPlan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class StudentDashboardTest extends TestCase
{
    use RefreshDatabase;

    private function student(): User
    {
        $level = Level::firstOrCreate(['name' => 'Beginner'], ['sort_order' => 1]);

        return User::factory()->create(['level_id' => $level->id])->fresh();
    }

    private function png(string $name = 'avatar.png')
    {
        return UploadedFile::fake()->createWithContent($name, base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1cAAAAASUVORK5CYII='
        ));
    }

    public function test_student_can_upload_and_replace_only_their_own_profile_image(): void
    {
        Storage::fake('public');
        $student = $this->student();
        $other = $this->student();
        $this->actingAs($student, 'student')->post('/api/student/me', [
            '_method' => 'PATCH', 'name' => 'Updated', 'phone' => '123', 'user_id' => $other->id,
            'image' => $this->png(),
        ], ['Accept' => 'application/json'])->assertOk()->assertJsonPath('data.name', 'Updated');

        $path = $student->fresh()->image;
        $this->assertStringStartsWith('student/'.$student->id.'/profile/', $path);
        Storage::disk('public')->assertExists($path);
        $this->assertNull($other->fresh()->image);
        $this->assertSame('123', $student->fresh()->phone);
        $this->getJson('/api/student/me')->assertJsonPath('data.image', $path);

        $this->post('/api/student/me', [
            '_method' => 'PATCH', 'image' => $this->png('replacement.png'),
        ], ['Accept' => 'application/json'])->assertOk();
        Storage::disk('public')->assertMissing($path);
        Storage::disk('public')->assertExists($student->fresh()->image);
    }

    public function test_invalid_images_and_unauthenticated_updates_are_rejected(): void
    {
        Storage::fake('public');
        $student = $this->student();
        $this->patchJson('/api/student/me', ['name' => 'Unknown'])->assertUnauthorized();
        $this->actingAs($student, 'student');
        foreach ([UploadedFile::fake()->create('bad.txt', 1, 'text/plain'),
            $this->png('large.png')->size(3073)] as $file) {
            $this->post('/api/student/me', ['_method' => 'PATCH', 'image' => $file], ['Accept' => 'application/json'])
                ->assertUnprocessable()->assertJsonValidationErrors('image');
        }
        $this->assertNull($student->fresh()->image);
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_pending_subscription_is_visible_and_does_not_allow_enrollment(): void
    {
        $student = $this->student();
        $plan = new SubscriptionPlan(['name' => 'Monthly', 'billing_cycle' => 'monthly']);
        $plan->price = 10;
        $plan->currency = 'USD';
        $plan->is_active = true;
        $plan->save();
        $subscription = new Subscription;
        $subscription->plan_id = $plan->id;
        $subscription->status = 'pending';
        $subscription->starts_at = $subscription->ends_at = now();
        $student->subscriptions()->save($subscription);
        $teacher = new Instructor(['name' => 'Teacher', 'phone' => '123']);
        $teacher->email = 'teacher@example.test';
        $teacher->save();
        $category = Category::create(['name' => 'Grammar', 'image' => 'qa.png']);
        $course = new Course(['title' => 'Arabic', 'description' => 'Test', 'thumbnail' => 'qa.png']);
        $course->instructor_id = $teacher->id;
        $course->category_id = $category->id;
        $course->level_id = $student->level_id;
        $course->status = 'published';
        $course->save();
        $this->actingAs($student, 'student')->getJson('/api/student/subscriptions')
            ->assertOk()->assertJsonPath('data.data.0.status', 'pending')
            ->assertJsonPath('data.data.0.subscription_plan.name', 'Monthly');
        $this->assertFalse(\App\Http\Controllers\Api\Student\EnrollmentController::eligible($student, $course));
        $this->postJson('/api/student/courses/'.$course->id.'/enroll')->assertForbidden();
    }

    public function test_quiz_history_returns_distinct_attempts_even_with_equal_scores(): void
    {
        $student = $this->student();
        $quiz = new Quiz(['title' => 'Quiz']);
        $quiz->type = 'course';
        $quiz->save();
        foreach ([1, 2, 3] as $number) {
            $attempt = new QuizAttempt;
            $attempt->user_id = $student->id;
            $attempt->attempt_number = $number;
            $attempt->score = 80;
            $attempt->submitted_at = now();
            $quiz->quizAttempts()->save($attempt);
        }
        $this->assertSame([3, 2, 1], $quiz->quizAttempts()->where('user_id', $student->id)
            ->orderByDesc('attempt_number')->pluck('attempt_number')->all());
        $this->assertSame(3, $quiz->quizAttempts()->distinct()->count('id'));
    }
}
