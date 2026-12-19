<?php

namespace Tests\Feature;

use App\Models\Quiz;
use App\Models\User;
use Database\Seeders\DemoSeeder;
use Database\Seeders\PlacementTestSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class DemoSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_demo_can_be_seeded_twice_without_changing_existing_data(): void
    {
        $this->seed(PlacementTestSeeder::class);
        $existing = User::factory()->create(['name' => 'Existing student']);

        $this->seed(DemoSeeder::class);
        $before = $this->snapshot();
        $this->travel(2)->days();
        $this->seed(DemoSeeder::class);

        $this->assertSame($before, $this->snapshot());
        $this->assertSame('Existing student', $existing->fresh()->name);
        $this->assertSame(15, Quiz::where('type', 'placement')->sole()->questions()->count());
        $this->assertSame([], DB::select('PRAGMA foreign_key_check'));
    }

    public function test_demo_roles_can_login_and_use_their_seeded_data(): void
    {
        $this->seed(DemoSeeder::class);

        $this->getJson('/api/courses')->assertOk()->assertJsonPath('data.total', 3);
        $this->getJson('/api/instructors')->assertOk()->assertJsonPath('data.total', 2);
        $this->withHeader('Origin', 'http://localhost:5173')->withCredentials();

        $this->signIn('student', 'student@abjad.test');
        $this->getJson('/api/student/placement/result')->assertOk()->assertJsonPath('data.level.name', 'Beginner');
        $this->getJson('/api/student/enrollments')->assertOk()->assertJsonPath('data.total', 2);
        $this->getJson('/api/student/payments')->assertOk()->assertJsonPath('data.total', 1);

        $this->signIn('student', 'placement@abjad.test');
        $this->getJson('/api/student/placement')->assertOk()->assertJsonCount(15, 'data.questions');
        $this->getJson('/api/student/placement/result')->assertOk()->assertJsonPath('data.attempt', null);

        $this->signIn('student', 'graduate@abjad.test');
        $this->getJson('/api/student/level-exam')->assertOk()->assertJsonPath('data.eligible', true);

        $this->signIn('instructor', 'instructor@abjad.test');
        $this->getJson('/api/instructor/dashboard')->assertOk();
        $this->getJson('/api/instructor/earnings')->assertOk()->assertJsonPath('data.history.total', 1);

        $this->signIn('admin', 'admin@abjad.test');
        $this->getJson('/api/admin/dashboard')->assertOk();
        $this->getJson('/api/admin/subscription-requests')->assertOk()->assertJsonPath('data.total', 1);
        $this->getJson('/api/admin/payments')->assertOk()->assertJsonPath('data.total', 1);
    }

    private function signIn(string $role, string $email): void
    {
        Auth::forgetGuards();
        $login = $this->postJson('/api/login', [
            'email' => $email, 'password' => DemoSeeder::PASSWORD, 'role' => $role,
        ])->assertOk()->assertJsonPath('data.role', $role);
        foreach ($login->headers->getCookies() as $cookie) {
            $this->withUnencryptedCookie($cookie->getName(), $cookie->getValue());
        }
        Auth::forgetGuards();
        $this->getJson('/api/'.$role.'/me')->assertOk()->assertJsonPath('data.email', $email);
    }

    private function snapshot(): array
    {
        $tables = [
            'levels', 'admins', 'users', 'instructors', 'instructor_applications', 'categories',
            'courses', 'lessons', 'quizzes', 'questions', 'subscription_plans', 'subscriptions',
            'payments', 'enrollments', 'progress', 'quiz_attempts', 'reviews',
            'instructor_earnings', 'withdrawals', 'notifications',
        ];

        return array_map(fn ($table) => DB::table($table)->orderBy('id')->get()
            ->map(fn ($row) => (array) $row)->all(), $tables);
    }
}
