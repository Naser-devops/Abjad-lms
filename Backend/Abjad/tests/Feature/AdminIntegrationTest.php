<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Instructor;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class AdminIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private function createAdmin(): Admin
    {
        $admin = new Admin(['name' => 'Test Admin']);
        $admin->email = 'admin@example.test';
        $admin->password = 'test-only-password';
        $admin->save();

        return $admin;
    }

    private function cookiesFrom(TestResponse $response): void
    {
        foreach ($response->headers->getCookies() as $cookie) {
            $this->withUnencryptedCookie($cookie->getName(), $cookie->getValue());
        }
    }

    public function test_admin_session_opens_all_pages_and_logs_out(): void
    {
        $admin = $this->createAdmin();
        $this->withHeader('Origin', 'http://localhost:5173')->withCredentials();
        $this->cookiesFrom($this->get('/sanctum/csrf-cookie')->assertNoContent());
        $response = $this->postJson('/api/login', [
            'role' => 'admin', 'email' => $admin->email, 'password' => 'test-only-password',
        ])->assertOk()->assertJsonPath('data.role', 'admin')->assertJsonMissingPath('data.account.password');
        $this->cookiesFrom($response);
        Auth::forgetGuards();
        $this->getJson('/api/admin/me')->assertOk()->assertJsonPath('data.email', $admin->email);
        $this->getJson('/api/admin/dashboard')->assertOk();
        foreach (['users', 'students', 'instructors', 'instructor-applications', 'courses',
            'levels', 'enrollments', 'payments', 'plans'] as $page) {
            $this->getJson("/api/admin/{$page}?page=1&per_page=10")->assertOk()
                ->assertJsonStructure(['data' => ['data', 'current_page', 'last_page']]);
        }
        foreach (['users', 'courses', 'levels', 'enrollments'] as $report) {
            $query = '?date_from=2026-01-01&date_to=2026-12-31';
            $this->getJson("/api/admin/reports/{$report}".$query)->assertOk();
            $this->get("/api/admin/reports/{$report}/export".$query)->assertOk()->assertDownload();
        }
        $this->postJson('/api/admin/logout')->assertNoContent();
        Auth::forgetGuards();
        $this->getJson('/api/admin/me')->assertUnauthorized();
        $this->getJson('/api/admin/dashboard')->assertUnauthorized();
    }

    public function test_plan_validation_search_pagination_update_and_delete(): void
    {
        $this->actingAs($this->createAdmin(), 'admin');
        $path = '/api/admin/plans';
        $this->postJson($path, ['price' => -1])->assertJsonValidationErrors(['price', 'name', 'billing_cycle']);
        foreach (['Study One', 'Study Two'] as $name) {
            $id = $this->postJson($path, [
                'name' => $name, 'billing_cycle' => 'monthly', 'price' => 10,
                'currency' => 'JOD', 'is_active' => true,
            ])->assertCreated()->json('data.id');
        }
        $this->getJson($path.'?search=Study&billing_cycle=monthly&page=2&per_page=1')
            ->assertOk()->assertJsonPath('data.total', 2)->assertJsonPath('data.current_page', 2);
        $this->patchJson($path.'/'.$id, ['name' => 'New plan'])->assertOk()->assertJsonPath('data.name', 'New plan');
        $this->deleteJson($path.'/'.$id)->assertNoContent();
    }

    public function test_application_documents_require_an_admin_and_match_the_applicant(): void
    {
        Storage::fake('local');
        $teacher = new Instructor(['name' => 'Teacher', 'phone' => '123']);
        $teacher->email = 'teacher@example.test';
        $teacher->password = 'test-only-password';
        $teacher->status = 'active';
        $teacher->save();
        $cv = "instructor/{$teacher->id}/cv/demo.pdf";
        $certificate = "instructor/{$teacher->id}/certificates/demo.png";
        $application = $teacher->application()->create([
            'specialization' => 'Arabic', 'qualification' => 'Degree', 'cv' => $cv,
            'certificates' => [$certificate],
        ]);
        Storage::disk('local')->put($cv, 'test-cv');
        Storage::disk('local')->put($certificate, 'test-certificate');
        $base = "/api/admin/instructor-applications/{$teacher->id}/documents";
        $this->getJson($base.'/cv')->assertUnauthorized();
        $this->actingAs(User::factory()->create(), 'student')->getJson($base.'/cv')->assertForbidden();
        auth('student')->logout();
        Auth::forgetGuards();
        $this->actingAs($this->createAdmin(), 'admin');
        $this->get($base.'/cv')->assertOk()->assertDownload('cv.pdf');
        $this->get($base.'/certificates/0')->assertOk()->assertDownload('certificate-1.png');
        $this->getJson($base.'/certificates/5')->assertNotFound();
        $this->getJson($base.'/cv/0')->assertNotFound();
        $this->getJson($base.'/other')->assertNotFound();
        Storage::disk('local')->delete($cv);
        $this->getJson($base.'/cv')->assertNotFound();
        $other = 'instructor/9999/cv/private.pdf';
        Storage::disk('local')->put($other, 'other');
        $application->update(['cv' => $other]);
        $this->getJson($base.'/cv')->assertNotFound();
    }

    public function test_student_cannot_export_admin_reports(): void
    {
        $this->actingAs(User::factory()->create(), 'student');
        $this->getJson('/api/admin/reports/users/export')->assertForbidden();
    }
}
