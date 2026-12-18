<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use RuntimeException;
use Tests\TestCase;

class InstructorMigrationTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        // Recreate the legacy schema in its own in-memory database.
        config(['database.connections.legacy' => [
            'driver' => 'sqlite', 'database' => ':memory:', 'foreign_key_constraints' => true,
        ]]);
        DB::setDefaultConnection('legacy');
        (require database_path('migrations/2026_12_17_000005_create_instructors_table.php'))->up();
        (require database_path('migrations/2026_12_17_123909_create_instructor_applications_table.php'))->up();
    }

    private function details(): array
    {
        return [
            'specialization' => 'Grammar', 'experience_years' => 3, 'qualification' => 'MA',
            'cv' => 'private/cv.pdf', 'certificates' => '["certificate.pdf"]',
            'approval_status' => 'approved', 'reviewed_at' => '2025-10-01 00:00:00',
        ];
    }

    private function instructor(string $email, bool $archived = false): int
    {
        return DB::table('instructors')->insertGetId($this->details() + [
            'email' => $email, 'name' => 'Teacher', 'phone' => '123456789',
            'deleted_at' => $archived ? now() : null, 'created_at' => '2025-09-01 00:00:00',
        ]);
    }

    public function test_upgrade_preserves_archived_instructors_and_reuses_identical_applications(): void
    {
        $active = $this->instructor('active@example.test');
        $archived = $this->instructor('archived@example.test', true);
        DB::table('instructor_applications')->insert($this->details() + ['instructor_id' => $active]);

        (require database_path('migrations/2026_12_17_123910_refactor_instructors_table.php'))->up();

        $this->assertDatabaseCount('instructor_applications', 2);
        $this->assertDatabaseHas('instructor_applications', $this->details() + [
            'instructor_id' => $archived, 'submitted_at' => '2025-09-01 00:00:00',
        ]);
        $this->assertTrue(DB::table('instructors')->where('id', $archived)->whereNotNull('deleted_at')->exists());
        $this->assertFalse(Schema::hasColumn('instructors', 'cv'));
    }

    public function test_conflict_preserves_both_versions_and_rolls_back_partial_copies(): void
    {
        $first = $this->instructor('first@example.test');
        $second = $this->instructor('second@example.test');
        DB::table('instructor_applications')->insert([
            'instructor_id' => $second, 'qualification' => 'PhD',
        ] + $this->details());

        try {
            (require database_path('migrations/2026_12_17_123910_refactor_instructors_table.php'))->up();
            $this->fail('Expected a conflicting application to stop the upgrade.');
        } catch (RuntimeException $error) {
            $this->assertStringContainsString('Conflicting application', $error->getMessage());
        }

        $this->assertDatabaseMissing('instructor_applications', ['instructor_id' => $first]);
        $this->assertDatabaseHas('instructors', ['id' => $second, 'qualification' => 'MA']);
        $this->assertDatabaseHas('instructor_applications', ['instructor_id' => $second, 'qualification' => 'PhD']);
    }
}
