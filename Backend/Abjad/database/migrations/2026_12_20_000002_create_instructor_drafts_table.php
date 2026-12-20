<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('instructor_drafts', function (Blueprint $table) {
            $table->foreignId('instructor_id')->constrained()->cascadeOnDelete();
            $table->string('scope', 120);
            $table->unsignedInteger('version')->default(0);
            $table->text('payload')->nullable();
            $table->timestamps();
            $table->primary(['instructor_id', 'scope']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('instructor_drafts');
    }
};
