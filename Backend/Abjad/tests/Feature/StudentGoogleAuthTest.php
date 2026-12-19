<?php

namespace Tests\Feature;

use App\Models\Level;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Route;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;
use Tests\TestCase;

class StudentGoogleAuthTest extends TestCase
{
    use RefreshDatabase;

    private const FRONTEND = 'http://localhost:5173';

    private const CALLBACK = 'http://localhost/api/student/google/callback';

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.google.client_id' => 'test',
            'services.google.client_secret' => 'test',
            'services.google.student_redirect_uri' => self::CALLBACK,
            'services.google.frontend' => self::FRONTEND,
        ]);
        Http::preventStrayRequests();
    }

    public function test_verified_google_student_can_register_and_sign_in_again(): void
    {
        $level = Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        $this->fakeGoogle();

        $callback = $this->beginGoogle('/api/student/google/redirect?page=register&course=%2Fcourses%2F42');
        $this->get($callback)->assertRedirect(self::FRONTEND.'/login?google=signed-in&course=%2Fcourses%2F42');
        $student = User::where('google_id', 'test-student-subject')->sole();
        $this->assertAuthenticatedAs($student, 'student');
        $this->assertSame($level->id, $student->level_id);

        $this->get($this->beginGoogle())->assertRedirect(self::FRONTEND.'/login?google=signed-in');
        $this->assertAuthenticatedAs($student, 'student');
        $this->assertDatabaseCount('users', 1);
    }

    public function test_existing_password_account_is_not_linked_by_email(): void
    {
        $existing = User::factory()->create(['email' => 'student@example.test']);
        $this->fakeGoogle();

        $this->get($this->beginGoogle())->assertRedirect(self::FRONTEND.'/login?google=account-exists');

        $this->assertGuest('student');
        $this->assertNull($existing->fresh()->google_id);
    }

    public function test_invalid_callback_is_rejected_and_consumes_student_state(): void
    {
        Http::fake();
        $callback = $this->beginGoogle('/api/student/google/redirect?page=register&course=https%3A%2F%2Fexample.test');
        $this->get('/api/student/google/callback?state=mismatch&code=demo')
            ->assertRedirect(self::FRONTEND.'/register?google=failed');
        $this->get($callback)->assertRedirect(self::FRONTEND.'/login?google=failed');
        $this->assertGuest('student');
        Http::assertNothingSent();
    }

    public function test_missing_google_configuration_returns_to_the_student_form(): void
    {
        config(['services.google.student_redirect_uri' => null]);

        $this->get('/api/student/google/redirect?page=register')
            ->assertRedirect(self::FRONTEND.'/register?google=unavailable');
    }

    public function test_browser_oauth_routes_use_one_session_middleware_stack(): void
    {
        foreach (['redirect', 'callback'] as $path) {
            $route = Route::getRoutes()->match(\Illuminate\Http\Request::create('/api/student/google/'.$path));
            $middleware = Route::gatherRouteMiddleware($route);

            $this->assertContains(\Illuminate\Session\Middleware\StartSession::class, $middleware);
            $this->assertNotContains(EnsureFrontendRequestsAreStateful::class, $middleware);
        }
    }

    private function beginGoogle(string $url = '/api/student/google/redirect'): string
    {
        $response = $this->get($url)->assertRedirect();
        $location = $response->headers->get('Location');
        $this->assertSame('accounts.google.com', parse_url($location, PHP_URL_HOST));
        parse_str(parse_url($location, PHP_URL_QUERY), $query);
        $this->assertSame(self::CALLBACK, $query['redirect_uri']);

        return '/api/student/google/callback?'.http_build_query(['code' => 'demo', 'state' => $query['state']]);
    }

    private function fakeGoogle(): void
    {
        Http::fake([
            'oauth2.googleapis.com/token' => Http::response(['access_token' => 'test-token']),
            'openidconnect.googleapis.com/v1/userinfo' => Http::response([
                'sub' => 'test-student-subject',
                'email_verified' => true,
                'email' => 'student@example.test',
                'name' => 'Google Student',
            ]),
        ]);
    }
}
