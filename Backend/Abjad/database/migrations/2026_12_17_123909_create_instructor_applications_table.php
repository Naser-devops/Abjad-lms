<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('instructor_applications', function (Blueprint $table) {
            $table->id();
            // Resubmissions update the same application.
            $table->foreignId('instructor_id')->unique()->constrained('instructors')->restrictOnDelete();
            $table->string('specialization');
            $table->unsignedInteger('experience_years')->default(0);
            $table->string('qualification');
            $table->string('cv');
            $table->json('certificates');
            $table->enum('approval_status', ['pending', 'approved', 'rejected'])->default('pending');
            $table->text('rejection_reason')->nullable();
            $table->timestamp('submitted_at')->useCurrent();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        if (DB::table('instructor_applications')->exists()) {
            throw new RuntimeException('Cannot drop instructor_applications while applications exist. Preserve their data first.');
        }

        Schema::dropIfExists('instructor_applications');
    }
};
