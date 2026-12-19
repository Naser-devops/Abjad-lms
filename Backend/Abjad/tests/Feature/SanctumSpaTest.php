<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Level;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class SanctumSpaTest extends TestCase
{
    use RefreshDatabase;

    public function test_spa_student_registration_login_profile_and_logout(): void
    {
        Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        $this->withHeader('Origin', 'http://localhost:5173')->withCredentials();

        $csrf = $this->get('/sanctum/csrf-cookie')->assertNoContent()->assertCookie('XSRF-TOKEN');
        $this->rememberCookies($csrf);
        $registered = $this->postJson('/api/register/student', [
            'name' => 'Student', 'email' => 'student@example.com',
            'password' => 'password123', 'password_confirmation' => 'password123',
        ])->assertCreated();
        $this->rememberCookies($registered);
        $loggedIn = $this->postJson('/api/login', [
            'email' => 'student@example.com', 'password' => 'password123', 'role' => 'student',
        ])->assertOk()->assertJsonPath('data.role', 'student');
        $this->rememberCookies($loggedIn);
        Auth::forgetGuards();
        $this->getJson('/api/student/me')->assertOk()->assertJsonPath('data.email', 'student@example.com');
        $this->getJson('/api/admin/me')->assertForbidden();
        $this->postJson('/api/student/logout')->assertNoContent();
        $this->getJson('/api/student/me')->assertUnauthorized();
    }

    public function test_spa_instructor_and_admin_login_replace_previous_role(): void
    {
        $this->withHeader('Origin', 'http://localhost:5173')->withCredentials();
        $csrf = $this->get('/sanctum/csrf-cookie')->assertNoContent();
        $this->rememberCookies($csrf);
        $registered = $this->postJson('/api/register/instructor', [
            'name' => 'Teacher', 'email' => 'teacher@example.com',
            'password' => 'password123', 'password_confirmation' => 'password123',
        ])->assertCreated()->assertJsonPath('data.approval_status', 'incomplete');
        $this->rememberCookies($registered);
        $loggedIn = $this->postJson('/api/login', [
            'email' => 'teacher@example.com', 'password' => 'password123', 'role' => 'instructor',
        ])->assertOk();
        $this->rememberCookies($loggedIn);
        Auth::forgetGuards();
        $this->getJson('/api/instructor/me')->assertOk();
        $this->getJson('/api/instructor/courses')->assertForbidden();

        $admin = new Admin(['name' => 'Admin']);
        $admin->email = 'admin@example.com';
        $admin->password = 'password123';
        $admin->save();
        $adminLogin = $this->postJson('/api/login', [
            'email' => 'admin@example.com', 'password' => 'password123', 'role' => 'admin',
        ])->assertOk();
        $this->rememberCookies($adminLogin);
        Auth::forgetGuards(); // Each real HTTP request starts with fresh guard instances.
        $this->getJson('/api/admin/me')->assertOk()->assertJsonPath('data.email', 'admin@example.com');
        $this->getJson('/api/instructor/me')->assertForbidden();
    }

    public function test_student_registration_has_a_separate_limit_from_login(): void
    {
        Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        $this->withHeader('Origin', 'http://localhost:5173')->withCredentials();
        $this->rememberCookies($this->get('/sanctum/csrf-cookie')->assertNoContent());

        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->postJson('/api/login', [
                'email' => 'new-student@example.com', 'password' => 'password123', 'role' => 'student',
            ])->assertUnauthorized();
        }

        $this->postJson('/api/register/student', [
            'name' => 'New Student', 'email' => 'new-student@example.com',
            'password' => 'password123', 'password_confirmation' => 'password123',
        ])->assertCreated();

        for ($request = 0; $request < 4; $request++) {
            $this->postJson('/api/register/student', [])->assertUnprocessable();
        }
        $this->postJson('/api/register/student', [])->assertTooManyRequests();
    }

    public function test_routes_use_sanctum_and_stateful_configuration(): void
    {
        $route = Route::getRoutes()->match(Request::create('/api/student/me', 'GET'));
        $this->assertContains('auth:sanctum', $route->gatherMiddleware());
        $this->assertContains('role:student', $route->gatherMiddleware());
        $this->assertSame(['student', 'instructor', 'admin'], config('sanctum.guard'));
        $this->assertTrue(config('cors.supports_credentials'));
        $this->assertSame('http://localhost:5173', config('cors.allowed_origins')[0]);
        foreach (['student', 'instructor'] as $role) {
            $registration = Route::getRoutes()->match(Request::create('/api/register/'.$role, 'POST'));
            $this->assertContains('throttle:5,1,'.$role.'-registration', $registration->gatherMiddleware());
        }
    }

    public function test_stateful_post_requires_matching_csrf_token(): void
    {
        $this->app->instance('env', 'local'); // Laravel normally skips CSRF checks in the testing environment.
        try {
            $this->withHeader('Origin', 'http://localhost:5173')->withCredentials();
            $csrf = $this->get('/sanctum/csrf-cookie')->assertNoContent();
            $this->rememberCookies($csrf);
            $body = ['email' => 'student@example.com', 'password' => 'password123', 'role' => 'student'];
            $this->postJson('/api/login', $body)->assertStatus(419);
            $this->withHeader('X-CSRF-TOKEN', $this->app['session.store']->token());
            $this->postJson('/api/login', $body)->assertUnauthorized();
        } finally {
            $this->app->instance('env', 'testing');
        }
    }

    private function rememberCookies(TestResponse $response): void
    {
        foreach ($response->headers->getCookies() as $cookie) {
            $this->withUnencryptedCookie($cookie->getName(), $cookie->getValue());
        }
    }

    public function test_instructor_cookie_login_dashboard_and_logout(): void
    {
        $this->withHeader('Origin', 'http://localhost:5173')->withCredentials();
        config(['instructor.approval_required' => false]);
        $this->app['env'] = 'local';
        try {
            $csrf = $this->get('/sanctum/csrf-cookie')->assertNoContent();
            $this->rememberCookies($csrf);
            $this->postJson('/api/register/instructor', [])->assertStatus(419)->assertJsonPath('success', false);
            $this->withHeader('X-CSRF-TOKEN', session()->token());
            $data = ['name' => 'Teacher', 'email' => 'teacher@local.test', 'password' => 'password123', 'password_confirmation' => 'password123'];
            $this->rememberCookies($this->postJson('/api/register/instructor', $data)->assertCreated());
            $previous = session()->getId();
            $login = $this->postJson('/api/login', ['email' => $data['email'], 'password' => $data['password'], 'role' => 'instructor'])->assertOk()->assertJsonMissingPath('data.account.password');
            $this->assertNotSame($previous, session()->getId());
            $this->rememberCookies($login);
            Auth::forgetGuards();
            $this->getJson('/api/instructor/me')->assertJsonPath('data.can_access_dashboard', true);
            $this->getJson('/api/instructor/dashboard')->assertOk();
            $this->withHeader('X-CSRF-TOKEN', session()->token());
            $this->postJson('/api/instructor/logout')->assertNoContent();
            Auth::forgetGuards();
            $this->getJson('/api/instructor/me')->assertUnauthorized();
        } finally {
            $this->app['env'] = 'testing';
        }
    }
}
