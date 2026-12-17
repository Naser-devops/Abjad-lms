<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Category;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Instructor;
use App\Models\Level;
use App\Models\Progress;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Tests\TestCase;

class AdminModuleTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_routes_reject_other_roles_and_dashboard_has_six_month_charts(): void
    {
        $level = Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        $student = User::factory()->create(['level_id' => $level->id])->fresh();
        $this->getJson('/api/admin/users')->assertUnauthorized();
        $this->actingAs($student, 'student')->getJson('/api/admin/users')->assertForbidden();
        auth('student')->logout();
        Auth::forgetGuards();
        $this->actingAs($this->admin(), 'admin');
        $response = $this->getJson('/api/admin/dashboard')->assertOk()
            ->assertJsonPath('data.total_users', 1)->assertJsonPath('data.active_students', 1);
        $this->assertCount(6, $response->json('data.monthly_student_registrations.labels'));
        $this->assertCount(6, $response->json('data.monthly_course_enrollments.values'));
    }

    public function test_all_users_uses_role_and_id_with_database_pagination(): void
    {
        $level = Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        $student = User::factory()->create(['name' => 'Ali Student', 'level_id' => $level->id])->fresh();
        $instructor = $this->instructor('Ali Instructor');
        $this->assertSame($student->id, $instructor->id);
        $this->actingAs($this->admin(), 'admin')->getJson('/api/admin/users?search=Ali&per_page=1&sort_by=role&sort_dir=asc')
            ->assertOk()->assertJsonPath('data.total', 2)->assertJsonPath('data.per_page', 1)
            ->assertJsonPath('data.data.0.role', 'instructor')
            ->assertJsonPath('data.data.0.approval_status', 'approved');
        $this->getJson('/api/admin/users?role=student&status=active')->assertOk()
            ->assertJsonPath('data.total', 1)->assertJsonPath('data.data.0.role', 'student');
    }

    public function test_admin_student_crud_and_safe_deletion(): void
    {
        $level = Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        $this->actingAs($this->admin(), 'admin');
        $created = $this->postJson('/api/admin/students', [
            'name' => 'New Student', 'email' => 'new@student.test', 'level_id' => $level->id,
            'password' => 'password123', 'password_confirmation' => 'password123',
        ])->assertCreated()->assertDontSee('password123');
        $studentId = $created->json('data.id');
        $this->assertTrue(password_verify('password123', User::find($studentId)->password));
        $this->patchJson('/api/admin/students/'.$studentId, ['status' => 'suspended', 'name' => 'Updated Student'])
            ->assertOk()->assertJsonPath('data.status', 'suspended');
        $this->getJson('/api/admin/students?search=Updated&placement_test_taken=0')->assertOk()->assertJsonPath('data.total', 1);
        $this->deleteJson('/api/admin/students/'.$studentId)->assertNoContent();

        $student = User::factory()->create(['level_id' => $level->id])->fresh();
        $instructor = $this->instructor('Teacher');
        $course = $this->course($instructor, $level);
        $enrollment = new Enrollment;
        $enrollment->user_id = $student->id;
        $enrollment->course_id = $course->id;
        $enrollment->enrolled_at = now();
        $enrollment->save();
        $this->deleteJson('/api/admin/students/'.$student->id)->assertStatus(409);
    }

    public function test_instructor_crud_and_application_decisions(): void
    {
        $this->actingAs($this->admin(), 'admin');
        $created = $this->postJson('/api/admin/instructors', [
            'name' => 'Teacher', 'email' => 'new@teacher.test', 'password' => 'password123',
            'password_confirmation' => 'password123', 'phone' => '123', 'specialization' => 'Arabic',
            'qualification' => 'Degree', 'cv' => 'cv.pdf', 'certificates' => ['certificate.pdf'],
        ])->assertCreated()->assertJsonPath('data.application.approval_status', 'pending')->assertDontSee('password123');
        $id = $created->json('data.id');
        $this->patchJson('/api/admin/instructors/'.$id, ['status' => 'suspended', 'approval_status' => 'approved'])
            ->assertOk()->assertJsonPath('data.application.approval_status', 'pending');
        $this->getJson('/api/admin/instructor-applications?approval_status=pending')->assertOk()->assertJsonPath('data.total', 1);
        $this->getJson('/api/admin/instructors?search=Teacher')->assertOk()
            ->assertJsonPath('data.data.0.enrolled_students_count', 0);
        $this->getJson('/api/admin/instructor-applications/'.$id)->assertOk()->assertJsonPath('data.cv', 'cv.pdf');
        $this->patchJson('/api/admin/instructor-applications/'.$id.'/reject', ['rejection_reason' => 'Incomplete CV'])
            ->assertOk()->assertJsonPath('data.approval_status', 'rejected');
        $this->patchJson('/api/admin/instructor-applications/'.$id.'/approve')->assertStatus(409);
        $this->deleteJson('/api/admin/instructors/'.$id)->assertNoContent();

        $instructor = $this->instructor('Another Teacher');
        $level = Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        $this->course($instructor, $level);
        $this->deleteJson('/api/admin/instructors/'.$instructor->id)->assertStatus(409);
    }

    public function test_read_only_course_monitoring_enrollments_reports_and_csv(): void
    {
        $level = Level::create(['name' => '=Danger', 'sort_order' => 1]);
        $instructor = $this->instructor('Teacher');
        $course = $this->course($instructor, $level);
        $student = User::factory()->create(['level_id' => $level->id])->fresh();
        $enrollment = new Enrollment;
        $enrollment->user_id = $student->id;
        $enrollment->course_id = $course->id;
        $enrollment->enrolled_at = now();
        $enrollment->save();
        $this->actingAs($this->admin(), 'admin');
        $this->getJson('/api/admin/courses?search=Course&status=published&per_page=1')->assertOk()->assertJsonPath('data.total', 1);
        $this->getJson('/api/admin/courses/'.$course->id)->assertOk()->assertJsonPath('data.enrollments_count', 1);
        foreach (['status', 'archive', 'disable', 'publish'] as $action) {
            $this->patchJson('/api/admin/courses/'.$course->id.'/'.$action, ['status' => 'archived'])->assertNotFound();
        }
        $this->patchJson('/api/instructor/courses/'.$course->id.'/archive')->assertForbidden();
        $this->assertSame('published', $course->refresh()->status);
        $course->status = 'archived';
        $course->save();
        $this->getJson('/api/courses/'.$course->id)->assertOk();
        $this->getJson('/api/admin/courses/'.$course->id)->assertJsonPath('data.status', 'archived');
        $this->getJson('/api/admin/enrollments?search=Course&status=active')->assertOk()->assertJsonPath('data.total', 1);
        $this->patchJson('/api/admin/enrollments/'.$enrollment->id.'/status', ['status' => 'completed'])->assertStatus(409);
        foreach (['users', 'courses', 'enrollments', 'levels'] as $report) {
            $this->getJson('/api/admin/reports/'.$report)->assertOk();
            $this->get('/api/admin/reports/'.$report.'/export')->assertOk()
                ->assertHeader('content-type', 'text/csv; charset=UTF-8');
        }
        $csv = $this->get('/api/admin/reports/levels/export')->streamedContent();
        $this->assertStringContainsString("'=Danger", $csv);
        $this->getJson('/api/admin/reports/users?date_from=2026-12-20&date_to=2026-12-01')->assertUnprocessable();
    }

    public function test_admin_category_and_level_crud_preserves_placement_levels(): void
    {
        $this->actingAs($this->admin(), 'admin');
        $category = $this->postJson('/api/admin/categories', ['name' => 'Grammar', 'image' => 'grammar.jpg'])
            ->assertCreated()->json('data.id');
        $this->getJson('/api/admin/categories?search=Grammar')->assertOk()->assertJsonPath('data.total', 1);
        $this->patchJson('/api/admin/categories/'.$category, ['status' => 'inactive'])->assertOk();
        $this->getJson('/api/admin/categories/'.$category)->assertOk();
        $this->deleteJson('/api/admin/categories/'.$category)->assertNoContent();

        $level = $this->postJson('/api/admin/levels', ['name' => 'Beginner', 'sort_order' => 1])
            ->assertCreated()->json('data.id');
        $this->getJson('/api/admin/levels?search=Beginner')->assertOk()->assertJsonPath('data.total', 1);
        $this->patchJson('/api/admin/levels/'.$level, ['name' => 'Renamed'])->assertStatus(409);
        $this->deleteJson('/api/admin/levels/'.$level)->assertStatus(409);
    }

    public function test_admin_can_complete_enrollment_only_after_all_lessons(): void
    {
        $level = Level::create(['name' => 'Beginner', 'sort_order' => 1]);
        $course = $this->course($this->instructor('Teacher'), $level);
        $lesson = $course->lessons()->create(['title' => 'First', 'video_url' => 'video', 'duration_seconds' => 60, 'sort_order' => 1]);
        $student = User::factory()->create(['level_id' => $level->id])->fresh();
        $enrollment = new Enrollment;
        $enrollment->user_id = $student->id;
        $enrollment->course_id = $course->id;
        $enrollment->enrolled_at = now();
        $enrollment->save();
        $this->actingAs($this->admin(), 'admin');
        $this->patchJson('/api/admin/enrollments/'.$enrollment->id.'/status', ['status' => 'completed'])->assertStatus(409);
        $progress = new Progress;
        $progress->enrollment_id = $enrollment->id;
        $progress->lesson_id = $lesson->id;
        $progress->is_completed = true;
        $progress->save();
        $this->patchJson('/api/admin/enrollments/'.$enrollment->id.'/status', ['status' => 'completed'])
            ->assertOk()->assertJsonPath('data.status', 'completed');
        $this->getJson('/api/admin/enrollments/'.$enrollment->id)->assertOk()->assertJsonPath('data.progress.0.is_completed', true);
    }

    private function admin(): Admin
    {
        $admin = new Admin(['name' => 'Admin']);
        $admin->email = 'admin@example.test';
        $admin->password = 'password123';
        $admin->save();

        return $admin;
    }

    private function instructor(string $name): Instructor
    {
        $instructor = new Instructor(['name' => $name, 'phone' => '123']);
        $instructor->email = strtolower(str_replace(' ', '.', $name)).'@teacher.test';
        $instructor->password = 'password123';
        $instructor->status = 'active';
        $instructor->save();
        $application = $instructor->application()->create(['specialization' => 'Arabic', 'qualification' => 'Degree', 'cv' => 'cv.pdf', 'certificates' => []]);
        $application->approval_status = 'approved';
        $application->save();

        return $instructor;
    }

    private function course(Instructor $instructor, Level $level): Course
    {
        $category = Category::firstOrCreate(['name' => 'Grammar'], ['image' => 'grammar.jpg']);
        $course = new Course(['title' => 'Course', 'description' => 'Description', 'thumbnail' => 'image.jpg']);
        $course->instructor_id = $instructor->id;
        $course->category_id = $category->id;
        $course->level_id = $level->id;
        $course->status = 'published';
        $course->save();

        return $course;
    }

    public function test_email_uniqueness_ignores_only_the_edited_account(): void
    {
        $admin = $this->admin();
        $this->actingAs($admin, 'admin');
        $student = User::factory()->create();
        $teacher = $this->instructor('Arabic Teacher');
        $this->assertSame($student->id, $teacher->id);
        foreach ([['students', $student, $teacher], ['instructors', $teacher, $student]] as [$group,$account,$other]) {
            $base = '/api/admin/'.$group;
            $this->patchJson($base.'/'.$account->id, ['email' => $account->email])->assertOk();
            foreach ([$other->email, $admin->email] as $address) {
                $this->patchJson($base.'/'.$account->id, ['email' => $address])->assertJsonValidationErrors('email');
                $this->postJson($base, ['email' => $address])->assertJsonValidationErrors('email');
            }
        }
    }
}
