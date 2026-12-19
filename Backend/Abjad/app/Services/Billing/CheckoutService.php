<?php

namespace App\Services\Billing;

use App\Models\CheckoutAttempt;
use App\Models\Payment;
use App\Models\Subscription;
use App\Models\SubscriptionPlan;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Stripe\Exception\ApiErrorException;
use Stripe\Exception\InvalidRequestException;

class CheckoutService
{
    public function __construct(private StripeGateway $stripe) {}

    public function reserve(User $owner, int $planId): CheckoutAttempt
    {
        abort_unless(StripeGateway::mode() === 'stripe_sandbox', 503);

        return DB::transaction(function () use ($owner, $planId) {
            $user = User::lockForUpdate()->findOrFail($owner->id);
            abort_if(SubscriptionAccess::unavailable($user), 409);
            $pending = CheckoutAttempt::where('reserved_by', $user->id)->lockForUpdate()->first();
            if ($pending) {
                abort_unless($pending->plan_id === $planId && $pending->unresolved(), 409);

                return $pending;
            }

            $plan = SubscriptionPlan::where('is_active', true)->lockForUpdate()->findOrFail($planId);
            // The Eloquent decimal:2 cast always includes exactly two fractional digits.
            $cents = (int) str_replace('.', '', $plan->price);
            abort_unless(strtoupper($plan->currency) === 'USD' && $cents >= 50 && $cents <= 99999999, 422);

            $id = (string) Str::uuid();
            $attempt = new CheckoutAttempt;
            $attempt->forceFill([
                'id' => $id, 'user_id' => $user->id, 'reserved_by' => $user->id,
                'plan_id' => $plan->id, 'plan_name' => $plan->name, 'billing_cycle' => $plan->billing_cycle,
                'amount_cents' => $cents, 'currency' => 'USD', 'status' => 'creating',
                'return_url' => rtrim(config('services.stripe.frontend'), '/').'/student/checkout/'.$id,
            ])->save();

            return $attempt;
        }, 3);
    }

    // All provider I/O happens outside transactions. The browser, webhook and
    // scheduler share the same locked finalization path.
    public function sync(CheckoutAttempt $attempt, bool $cancel = false, ?string $eventId = null): array
    {
        abort_unless(StripeGateway::mode() === 'stripe_sandbox', 503);
        if (! $attempt->unresolved()) {
            return $this->result($attempt);
        }

        try {
            if (! $attempt->session_id) {
                // Never replay a create once Stripe may have pruned the key.
                if ($attempt->created_at->lte(now()->subHours(23))) {
                    return $this->creationIssue($attempt, 'unknown_creation');
                }
                try {
                    $session = $this->stripe->create($attempt);
                } catch (ApiErrorException $e) {
                    if (in_array($e->getHttpStatus(), [400, 401, 403], true) && $attempt->wasRecentlyCreated) {
                        // Record diagnostic fields only. Stripe error messages may contain key fragments.
                        logger()->warning('Stripe Sandbox rejected Checkout creation', [
                            'attempt' => $attempt->id, 'status' => $e->getHttpStatus(),
                            'request' => $e->getRequestId(), 'stripe_code' => $e->getStripeCode(),
                            'param' => $e instanceof InvalidRequestException ? $e->getStripeParam() : null,
                        ]);

                        return $this->creationIssue($attempt, 'invalid_request');
                    }
                    throw $e;
                }
            } else {
                $session = $this->stripe->retrieve($attempt->session_id);
            }

            abort_unless(is_string($session['id'] ?? null) && str_starts_with($session['id'], 'cs_test_')
                && ($session['livemode'] ?? null) === false
                && (! $attempt->session_id || $attempt->session_id === $session['id']), 502);

            if ($cancel && ($session['status'] ?? null) === 'open' && $this->matches($attempt, $session)) {
                try {
                    $session = $this->stripe->expire($session['id']);
                } catch (InvalidRequestException) {
                    // A concurrent payment may have won the race to close the session.
                    $session = $this->stripe->retrieve($session['id']);
                }
            }
        } catch (ApiErrorException $e) {
            logger()->warning('Stripe Sandbox request failed', [
                'attempt' => $attempt->id, 'stripe_code' => $e->getStripeCode(), 'request' => $e->getRequestId(),
            ]);
            abort(503, 'Checkout temporarily unavailable.');
        }

        return DB::transaction(function () use ($attempt, $session, $eventId) {
            $user = User::withTrashed()->lockForUpdate()->findOrFail($attempt->user_id);
            $row = CheckoutAttempt::lockForUpdate()->findOrFail($attempt->id);
            if (! $row->unresolved()) {
                return $this->result($row);
            }
            abort_unless(! $row->session_id || $row->session_id === $session['id'], 502);
            $row->session_id = $session['id'];
            $row->event_id ??= $eventId;
            $intentId = $session['payment_intent']['id'] ?? null;
            if (is_string($intentId) && str_starts_with($intentId, 'pi_')) {
                $row->payment_intent_id = $intentId;
            }
            if (is_int($session['expires_at'] ?? null)) {
                $row->expires_at = Carbon::createFromTimestampUTC($session['expires_at']);
            }

            $state = $session['status'] ?? null;
            $payment = $session['payment_status'] ?? null;
            if (! $this->matches($row, $session)) {
                $this->review($row, 'session_mismatch');
            } elseif ($state === 'complete' && $payment === 'paid') {
                $this->fulfill($row, $user, $session['payment_intent'] ?? null);
            } elseif ($state === 'expired' && $payment === 'unpaid') {
                $row->status = 'expired';
                $row->reserved_by = null;
            } elseif ($state === 'open' && $payment === 'unpaid' && $row->status !== 'processing') {
                $row->status = 'open';
            } else {
                $row->status = 'processing';
            }
            $row->save();

            return $this->result($row, $session['url'] ?? null);
        }, 3);
    }

    private function matches(CheckoutAttempt $row, array $session): bool
    {
        return ($session['livemode'] ?? null) === false
            && ($session['mode'] ?? null) === 'payment'
            && ($session['client_reference_id'] ?? null) === $row->id
            && ($session['metadata']['abjad_attempt'] ?? null) === $row->id
            && ($session['metadata']['plan_id'] ?? null) === (string) $row->plan_id
            && ($session['currency'] ?? null) === strtolower($row->currency)
            && ($session['amount_total'] ?? null) === $row->amount_cents;
    }

    private function fulfill(CheckoutAttempt $row, User $user, mixed $intent): void
    {
        $charge = $intent['latest_charge'] ?? null;
        $id = $intent['id'] ?? null;
        if (! is_string($id) || ! str_starts_with($id, 'pi_')
            || ($intent['livemode'] ?? null) !== false || ($intent['status'] ?? null) !== 'succeeded'
            || ($intent['amount_received'] ?? null) !== $row->amount_cents
            || ($intent['currency'] ?? null) !== 'usd'
            || ($charge['paid'] ?? null) !== true || ($charge['amount_refunded'] ?? null) !== 0
            || ($charge['disputed'] ?? null) !== false || ! is_int($charge['created'] ?? null)) {
            $this->review($row, 'payment_mismatch');

            return;
        }

        $plan = SubscriptionPlan::lockForUpdate()->find($row->plan_id);
        if (! $plan?->is_active || $plan->billing_cycle !== $row->billing_cycle
            || strtoupper($plan->currency) !== $row->currency || $plan->price !== $row->amount()
            || SubscriptionAccess::unavailable($user) || Payment::where('transaction_id', $id)->exists()) {
            $this->review($row, 'eligibility_or_duplicate');

            return;
        }

        $paidAt = Carbon::createFromTimestamp($charge['created'], config('app.timezone'));
        $subscription = new Subscription;
        $subscription->forceFill([
            'user_id' => $row->user_id, 'plan_id' => $row->plan_id, 'status' => 'active',
            'starts_at' => $paidAt, 'ends_at' => SubscriptionAccess::periodEnd($paidAt, $row->billing_cycle),
            'auto_renew' => false,
        ])->save();
        (new Payment)->forceFill([
            'subscription_id' => $subscription->id, 'transaction_id' => $id,
            'amount' => $row->amount(), 'currency' => $row->currency,
            'payment_method' => 'stripe', 'status' => 'paid', 'paid_at' => $paidAt,
        ])->save();
        $row->subscription_id = $subscription->id;
        $row->status = 'paid';
        $row->reserved_by = null;
    }

    private function creationIssue(CheckoutAttempt $attempt, string $reason): array
    {
        return DB::transaction(function () use ($attempt, $reason) {
            $row = CheckoutAttempt::lockForUpdate()->findOrFail($attempt->id);
            if ($row->status === 'creating') {
                if ($reason === 'invalid_request') {
                    $row->status = 'failed';
                    $row->reserved_by = null;
                } else {
                    $this->review($row, $reason);
                }
                $row->save();
            }

            return $this->result($row);
        });
    }

    private function review(CheckoutAttempt $row, string $reason): void
    {
        $row->status = 'review';
        $row->review_reason = $reason;
        logger()->warning('Checkout needs review', ['attempt' => $row->id, 'reason' => $reason]);
    }

    public function result(CheckoutAttempt $row, ?string $url = null): array
    {
        return [
            'id' => $row->id, 'status' => $row->status, 'plan' => $row->plan_name,
            'amount' => $row->amount(), 'currency' => $row->currency,
            'url' => $row->status === 'open' && str_starts_with((string) $url, 'https://checkout.stripe.com/') ? $url : null,
        ];
    }
}
