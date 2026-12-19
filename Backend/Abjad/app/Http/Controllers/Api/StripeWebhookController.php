<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CheckoutAttempt;
use App\Services\Billing\CheckoutService;
use App\Services\Billing\StripeGateway;
use Illuminate\Http\Request;
use Stripe\Exception\SignatureVerificationException;
use Stripe\Webhook;
use UnexpectedValueException;

class StripeWebhookController extends Controller
{
    public function __invoke(Request $request, CheckoutService $checkout)
    {
        abort_unless(StripeGateway::mode() === 'stripe_sandbox', 503);
        try {
            $event = Webhook::constructEvent(
                $request->getContent(),
                (string) $request->header('Stripe-Signature'),
                config('services.stripe.webhook_secret')
            );
        } catch (SignatureVerificationException|UnexpectedValueException) {
            return response()->json(['message' => 'Invalid webhook.'], 400);
        }

        if ($event->livemode !== false || ! in_array($event->type, [
            'checkout.session.completed', 'checkout.session.expired',
        ], true)) {
            return response()->noContent();
        }

        $session = $event->data->object;
        $id = $session->metadata->abjad_attempt ?? null;
        if (! is_string($id) || ! is_string($session->id ?? null)) {
            return response()->noContent();
        }
        $attempt = CheckoutAttempt::find($id);
        if (! $attempt) {
            return response()->noContent();
        }

        // If a response was lost, wait for the idempotent create retry to bind the session.
        abort_if(! $attempt->session_id && $attempt->status === 'creating', 503);
        abort_unless($attempt->session_id === $session->id, 400);
        if ($attempt->unresolved()) {
            $checkout->sync($attempt, eventId: $event->id);
        } elseif (! $attempt->event_id) {
            CheckoutAttempt::whereKey($id)->whereNull('event_id')->update(['event_id' => $event->id]);
        }

        return response()->noContent();
    }
}
