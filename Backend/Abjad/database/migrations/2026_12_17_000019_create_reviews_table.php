<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('course_id')->constrained('courses')->restrictOnDelete();
            $table->unsignedTinyInteger('course_rating');
            $table->unsignedTinyInteger('instructor_rating');
            $table->text('comment')->nullable();
            $table->timestamps();
            $table->unique(['user_id', 'course_id']);
        });

        // Always validate both ratings from 1 to 5 in the application.
        $connection = DB::connection();
        if ($connection->getDriverName() === 'mysql'
            && ! $connection->isMaria()
            && version_compare($connection->getServerVersion(), '8.0.16', '>=')) {
            $reviews = $connection->getQueryGrammar()->wrapTable('reviews');
            $connection->statement("ALTER TABLE {$reviews}
                ADD CONSTRAINT reviews_course_rating_check CHECK (course_rating BETWEEN 1 AND 5),
                ADD CONSTRAINT reviews_instructor_rating_check CHECK (instructor_rating BETWEEN 1 AND 5)");
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('reviews');
    }
};
