<?php

namespace App\Services\Billing;

use App\Models\CheckoutAttempt;
use Stripe\StripeClient;

class StripeGateway
{
    public static function mode(): string
    {
        if (! app()->environment('local', 'testing')) {
            return 'unavailable';
        }
        if (config('services.stripe.mode') === 'demo') {
            return 'demo';
        }

        return config('services.stripe.mode') === 'stripe_sandbox'
            && preg_match('/^sk_test_[a-zA-Z0-9]+$/D', (string) config('services.stripe.secret'))
            && preg_match('/^whsec_[a-zA-Z0-9]+$/D', (string) config('services.stripe.webhook_secret'))
            && preg_match('#^https?://(localhost|127\.0\.0\.1)(:\d{1,5})?/?$#D', (string) config('services.stripe.frontend'))
            ? 'stripe_sandbox' : 'unavailable';
    }

    public function create(CheckoutAttempt $attempt): array
    {
        return $this->client()->checkout->sessions->create([
            'mode' => 'payment',
            'allowed_payment_method_types' => ['card'],
            'adaptive_pricing' => ['enabled' => false],
            'client_reference_id' => $attempt->id,
            'metadata' => ['abjad_attempt' => $attempt->id, 'plan_id' => (string) $attempt->plan_id],
            'success_url' => $attempt->return_url,
            'cancel_url' => $attempt->return_url,
            'line_items' => [[
                'quantity' => 1,
                'price_data' => [
                    'currency' => 'usd',
                    'unit_amount' => $attempt->amount_cents,
                    'product_data' => ['name' => $attempt->plan_name],
                ],
            ]],
        ], ['idempotency_key' => 'abjad-checkout-'.$attempt->id])->toArray();
    }

    public function retrieve(string $id): array
    {
        return $this->client()->checkout->sessions->retrieve($id, [
            'expand' => ['payment_intent.latest_charge'],
        ])->toArray();
    }

    public function expire(string $id): array
    {
        return $this->client()->checkout->sessions->expire($id)->toArray();
    }

    private function client(): StripeClient
    {
        abort_unless(self::mode() === 'stripe_sandbox', 503);

        return new StripeClient(config('services.stripe.secret'));
    }
}
