<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('checkout_attempts', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            // Set to user_id while unresolved. Multiple completed rows may have NULL.
            $table->unsignedBigInteger('reserved_by')->nullable()->unique();
            // Preserve the quoted plan even if an unused plan is later deleted.
            $table->unsignedBigInteger('plan_id');
            $table->string('plan_name', 100);
            $table->string('billing_cycle', 10);
            $table->unsignedInteger('amount_cents');
            $table->char('currency', 3);
            $table->string('return_url');
            $table->string('status', 20)->index();
            $table->string('session_id')->nullable()->unique();
            $table->string('payment_intent_id')->nullable()->index();
            $table->string('event_id')->nullable()->unique();
            $table->foreignId('subscription_id')->nullable()->unique()->constrained()->restrictOnDelete();
            $table->timestamp('expires_at')->nullable();
            $table->string('review_reason')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('checkout_attempts');
    }
};
