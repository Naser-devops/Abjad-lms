<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Instructor;
use App\Models\Level;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicInstructorsTest extends TestCase
{
    use RefreshDatabase;

    public function test_directory_and_profiles_only_expose_public_instructors_and_published_courses(): void
    {
        $teacher = $this->instructor('Teacher', 'approved');
        $this->instructor('Able Teacher', 'approved');
        $pending = $this->instructor('Pending', 'pending');
        $suspended = $this->instructor('Suspended', 'approved', 'suspended');
        $deleted = $this->instructor('Deleted', 'approved');
        $deleted->delete();
        $category = Category::create(['name' => 'Reading', 'image' => 'reading.png']);
        $level = Level::create(['name' => 'Beginner', 'sort_order' => 1]);

        foreach (['published', 'draft', 'archived'] as $status) {
            $course = $teacher->courses()->make([
                'title' => ucfirst($status).' Course',
                'description' => 'Arabic lesson.',
                'thumbnail' => 'cover.png',
            ]);
            $course->category()->associate($category);
            $course->level()->associate($level);
            $course->status = $status;
            $course->save();
            if ($status === 'published') {
                $published = $course;
            }
        }

        $this->getJson('/api/instructors?per_page=1')
            ->assertOk()
            ->assertJsonPath('data.total', 2)
            ->assertJsonPath('data.data.0.id', $teacher->id)
            ->assertJsonPath('data.data.0.published_courses_count', 1)
            ->assertJsonMissingPath('data.data.0.email')
            ->assertJsonMissingPath('data.data.0.phone');

        $this->getJson('/api/instructors/'.$teacher->id)
            ->assertOk()
            ->assertJsonPath('data.instructor.bio', 'Teaches reading.')
            ->assertJsonPath('data.courses.total', 1)
            ->assertJsonPath('data.courses.data.0.title', 'Published Course')
            ->assertJsonMissingPath('data.instructor.email')
            ->assertJsonMissingPath('data.instructor.phone')
            ->assertDontSee('private-cv.pdf')
            ->assertDontSee('Draft Course')
            ->assertDontSee('Archived Course');

        foreach ([$pending, $suspended, $deleted] as $instructor) {
            $this->getJson('/api/instructors/'.$instructor->id)->assertNotFound();
        }
        $this->getJson('/api/courses/'.$published->id)->assertOk()
            ->assertJsonPath('data.instructor.has_public_profile', true);
        $this->getJson('/api/instructors?per_page=25')->assertUnprocessable();
    }

    private function instructor(string $name, string $approval, string $status = 'active'): Instructor
    {
        $instructor = new Instructor(['name' => $name, 'phone' => 'private-number', 'bio' => 'Teaches reading.']);
        $instructor->email = str_replace(' ', '-', strtolower($name)).'@example.test';
        $instructor->status = $status;
        $instructor->save();

        $application = $instructor->application()->make([
            'specialization' => 'Arabic',
            'qualification' => 'Degree',
            'cv' => 'private-cv.pdf',
            'certificates' => [],
        ]);
        $application->approval_status = $approval;
        $application->save();

        return $instructor;
    }
}
