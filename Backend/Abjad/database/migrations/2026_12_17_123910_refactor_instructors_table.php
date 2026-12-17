<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Include soft-deleted accounts before removing professional data.
        if (DB::table('instructors')->exists()) {
            throw new RuntimeException('Instructors exist. Migrate their professional data before dropping the original columns.');
        }

        Schema::table('instructors', function (Blueprint $table) {
            $table->string('phone', 30)->nullable()->change();
            $table->dropColumn([
                'specialization',
                'experience_years',
                'qualification',
                'cv',
                'certificates',
                'approval_status',
                'rejection_reason',
                'reviewed_at',
            ]);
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
