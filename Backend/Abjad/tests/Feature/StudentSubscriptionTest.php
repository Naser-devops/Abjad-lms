<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Category;
use App\Models\Course;
use App\Models\Instructor;
use App\Models\Level;
use App\Models\Subscription;
use App\Models\SubscriptionPlan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Tests\TestCase;

class StudentSubscriptionTest extends TestCase
{
    use RefreshDatabase;

    private function plan(string $cycle = 'monthly', string $price = '10.00'): SubscriptionPlan
    {
        $plan = new SubscriptionPlan(['name' => ucfirst($cycle), 'billing_cycle' => $cycle]);
        $plan->price = $price;
        $plan->is_active = true;
        $plan->save();

        return $plan;
    }

    private function admin(): Admin
    {
        $admin = new Admin(['name' => 'Test Admin']);
        $admin->email = 'admin@example.com';
        $admin->password = 'password123';
        $admin->save();

        return $admin;
    }

    private function course(Level $level, string $title): Course
    {
        $instructor = new Instructor(['name' => 'Teacher', 'phone' => '123']);
        $instructor->email = uniqid('teacher') . '@example.com';
        $instructor->password = 'password123';
        $instructor->status = 'active';
        $instructor->save();
        $category = Category::create(['name' => $title, 'image' => 'image.jpg']);
        $course = new Course(['title' => $title, 'description' => 'Test', 'thumbnail' => 'image.jpg']);
        $course->instructor_id = $instructor->id;
        $course->category_id = $category->id;
        $course->level_id = $level->id;
        $course->status = 'published';
        $course->save();
        $course->lessons()->create(['title' => 'First', 'video_url' => 'https://youtu.be/abcdefghijk',
            'duration_seconds' => 120, 'sort_order' => 1]);

        return $course;
    }

    public function test_demo_activation_sets_dates_and_allows_only_eligible_enrollment(): void
    {
        $this->travelTo(Carbon::parse('2028-01-31 10:30:00'));
        $student = User::factory()->create()->fresh();
        $advanced = Level::create(['name' => 'Advanced', 'sort_order' => 3]);
        $easy = $this->course($student->level, 'Basics');
        $hard = $this->course($advanced, 'Advanced');
        $plan = $this->plan();

        $id = $this->actingAs($student, 'student')->postJson('/api/student/subscriptions', [
            'plan_id' => $plan->id, 'status' => 'pending', 'ends_at' => '2099-01-01',
        ])->assertCreated()->assertJsonPath('data.status', 'active')->json('data.id');

        $this->assertDatabaseHas('subscriptions', [
            'id' => $id, 'user_id' => $student->id, 'status' => 'active', 'auto_renew' => false,
            'starts_at' => '2028-01-31 10:30:00', 'ends_at' => '2028-02-29 10:30:00',
        ]);
        $this->getJson('/api/student/subscriptions')->assertOk()
            ->assertJsonPath('data.data.0.id', $id)->assertJsonPath('data.data.0.status', 'active');
        $this->postJson('/api/student/subscriptions', ['plan_id' => $plan->id])->assertStatus(409);
        $this->postJson('/api/student/courses/' . $hard->id . '/enroll')->assertForbidden();
        $this->postJson('/api/student/courses/' . $easy->id . '/enroll')->assertCreated();

        $this->travelTo(Carbon::parse('2028-02-29 10:30:00'));
        $this->postJson('/api/student/courses/' . $easy->id . '/enroll')->assertForbidden();
        $this->postJson('/api/student/subscriptions', ['plan_id' => $this->plan('yearly')->id])
            ->assertCreated()->assertJsonPath('data.status', 'active');
        $this->assertDatabaseHas('subscriptions', [
            'user_id' => $student->id, 'starts_at' => '2028-02-29 10:30:00', 'ends_at' => '2029-02-28 10:30:00',
        ]);
        $this->assertDatabaseCount('payments', 0);
    }

    public function test_legacy_pending_is_untouched_and_admin_records_are_protected(): void
    {
        $student = User::factory()->create()->fresh();
        $plan = $this->plan();
        $pending = new Subscription;
        $pending->plan_id = $plan->id;
        $pending->starts_at = $pending->ends_at = now();
        $pending->auto_renew = false;
        $pending->status = 'pending';
        $student->subscriptions()->save($pending);

        $this->actingAs($student, 'student')->postJson('/api/student/subscriptions', ['plan_id' => $plan->id])
            ->assertStatus(409);
        $this->getJson('/api/admin/subscriptions')->assertForbidden();
        $this->assertDatabaseHas('subscriptions', ['id' => $pending->id, 'status' => 'pending']);
        $other = User::factory()->create()->fresh();
        Auth::forgetGuards();
        $active = $this->actingAs($other, 'student')->postJson('/api/student/subscriptions', ['plan_id' => $plan->id])
            ->assertCreated()->json('data.id');

        Auth::forgetGuards();
        $this->actingAs($this->admin(), 'admin')->getJson('/api/admin/subscriptions')
            ->assertOk()->assertJsonPath('data.total', 2)
            ->assertJsonFragment(['id' => $active, 'status' => 'active']);
        $this->assertDatabaseCount('payments', 0);
    }

    public function test_paid_plans_cannot_bypass_payment_verification_in_production(): void
    {
        app()->instance('env', 'production');
        $student = User::factory()->create()->fresh();
        $paid = $this->plan();
        $free = $this->plan('monthly', '0.00');

        $this->actingAs($student, 'student')->postJson('/api/student/subscriptions', ['plan_id' => $paid->id])
            ->assertStatus(402);
        $this->assertDatabaseCount('subscriptions', 0);
        $this->postJson('/api/student/subscriptions', ['plan_id' => $free->id])->assertCreated()
            ->assertJsonPath('data.status', 'active');
        $this->assertDatabaseCount('payments', 0);
    }
}
