<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('instructor_earnings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('instructor_id')->constrained('instructors')->restrictOnDelete();
            $table->date('period_month');
            $table->unsignedBigInteger('watch_seconds')->default(0);
            $table->decimal('watch_percentage', 9, 6)->default(0);
            $table->decimal('amount', 12, 2)->default(0);
            $table->char('currency', 3)->default('USD');
            $table->enum('status', ['pending', 'available', 'paid'])->default('pending');
            $table->timestamps();
            $table->unique(['instructor_id', 'period_month']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('instructor_earnings');
    }
};
