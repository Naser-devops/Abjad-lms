<?php

use App\Models\CheckoutAttempt;
use App\Services\Billing\CheckoutService;
use App\Services\Billing\StripeGateway;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('abjad:reconcile-checkout', function (CheckoutService $checkout) {
    if (StripeGateway::mode() !== 'stripe_sandbox') {
        $this->warn('Stripe Sandbox is unavailable.');

        return 1;
    }

    $errors = 0;
    $attempts = CheckoutAttempt::whereIn('status', ['creating', 'open', 'processing'])
        ->where('created_at', '<=', now()->subMinute())->lazyById(50);
    foreach ($attempts as $attempt) {
        try {
            $result = $checkout->sync($attempt);
            $this->line($attempt->id.' '.$result['status']);
        } catch (HttpExceptionInterface $e) {
            $this->warn($attempt->id.' retry later '.$e->getStatusCode());
            $errors++;
        }
    }

    return $errors ? 1 : 0;
})->purpose('Recheck unresolved Abjad Stripe Sandbox sessions');

if (StripeGateway::mode() === 'stripe_sandbox') {
    Schedule::command('abjad:reconcile-checkout')->everyFiveMinutes()->withoutOverlapping(30);
}
