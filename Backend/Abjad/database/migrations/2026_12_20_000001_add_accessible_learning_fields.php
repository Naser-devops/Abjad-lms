<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('lessons', function (Blueprint $table) {
            $table->text('transcript')->nullable();
            $table->string('captions_language', 35)->nullable();
            $table->string('resource_url', 500)->nullable();
            $table->string('resource_label')->nullable();
        });

        Schema::table('quiz_attempts', function (Blueprint $table) {
            $table->string('assessment_variant', 20)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('quiz_attempts', fn (Blueprint $table) => $table->dropColumn('assessment_variant'));
        Schema::table('lessons', fn (Blueprint $table) => $table->dropColumn([
            'transcript', 'captions_language', 'resource_url', 'resource_label',
        ]));
    }
};
