<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Upgrade only the original schema. Preserve archived instructors as well.
        // Run with writes paused. A conflict must stop the upgrade before any DDL.
        $fields = [
            'specialization', 'experience_years', 'qualification', 'cv',
            'certificates', 'approval_status', 'rejection_reason', 'reviewed_at',
        ];
        DB::transaction(function () use ($fields) {
            DB::table('instructors')->lockForUpdate()->chunkById(100, function ($rows) use ($fields) {
                foreach ($rows as $row) {
                    $source = array_intersect_key((array) $row, array_flip($fields));
                    $applications = DB::table('instructor_applications')->where('instructor_id', $row->id);
                    if (! $applications->exists()) {
                        DB::table('instructor_applications')->insert($source + [
                            'instructor_id' => $row->id,
                            'submitted_at' => $row->created_at ?? now(),
                            'created_at' => $row->created_at,
                            'updated_at' => $row->updated_at,
                        ]);
                    }

                    // A retry may find an identical copy. Never overwrite a newer submission.
                    $copy = (array) $applications->lockForUpdate()->first();
                    foreach ($source as $key => $value) {
                        $target = $copy[$key] ?? null;
                        if ($key === 'certificates') {
                            $value = json_decode($value, true, 512, JSON_THROW_ON_ERROR);
                            $target = json_decode($target, true, 512, JSON_THROW_ON_ERROR);
                        }
                        if ($value !== $target) {
                            throw new RuntimeException("Conflicting application for instructor {$row->id}. Resolve it before retrying.");
                        }
                    }
                }
            });
        });

        Schema::table('instructors', function (Blueprint $table) use ($fields) {
            $table->string('phone', 30)->nullable()->change();
            $table->dropColumn($fields);
        });
    }

    public function down(): void
    {
        // The original schema requires a phone number and professional details.
        if (DB::table('instructors')->exists() || DB::table('instructor_applications')->exists()) {
            throw new RuntimeException('Cannot restore required instructor fields while accounts or applications exist. A data migration is required.');
        }

        Schema::table('instructors', function (Blueprint $table) {
            $table->string('phone', 30)->nullable(false)->change();
            $table->string('specialization')->after('bio');
            $table->unsignedInteger('experience_years')->default(0)->after('specialization');
            $table->string('qualification')->after('experience_years');
            $table->string('cv')->after('qualification');
            $table->json('certificates')->after('cv');
            $table->enum('approval_status', ['pending', 'approved', 'rejected'])->default('pending')->after('certificates');
            $table->text('rejection_reason')->nullable()->after('approval_status');
            $table->timestamp('reviewed_at')->nullable()->after('rejection_reason');
        });
    }
};
