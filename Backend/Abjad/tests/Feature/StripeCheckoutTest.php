<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\CheckoutAttempt;
use App\Models\Subscription;
use App\Models\SubscriptionPlan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Stripe\ApiRequestor;
use Stripe\Exception\ApiConnectionException;
use Stripe\HttpClient\ClientInterface;
use Tests\TestCase;

class StripeCheckoutTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private SubscriptionPlan $plan;

    private ClientInterface $original;

    private array $session = [];

    private array $calls = [];

    private bool $interrupt = false;

    private bool $rejectNextCreate = false;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.stripe' => [
            'mode' => 'stripe_sandbox', 'secret' => 'sk_test_fixture',
            'webhook_secret' => 'whsec_fixture', 'frontend' => 'http://localhost:5173',
        ]]);
        $this->user = User::factory()->create()->fresh();
        $this->plan = (new SubscriptionPlan)->forceFill([
            'name' => 'Year', 'billing_cycle' => 'yearly', 'price' => '48.00',
            'currency' => 'USD', 'is_active' => true,
        ]);
        $this->plan->save();
        $this->original = ApiRequestor::httpClient();
        // Exercise Stripe's actual SDK through its HTTP boundary, without network or keys.
        $transport = $this->mock(ClientInterface::class);
        $transport->shouldReceive('request')->andReturnUsing(function ($method, $url, $headers, $params) {
            $this->calls[] = compact('method', 'url', 'headers', 'params');
            if (str_ends_with($url, '/checkout/sessions')) {
                // Endive rejects the legacy parameter on creation, even for card-only Checkout.
                if ($this->rejectNextCreate || array_key_exists('payment_method_types', $params)) {
                    $this->rejectNextCreate = false;

                    return [json_encode(['error' => [
                        'type' => 'invalid_request_error', 'param' => 'payment_method_types',
                        'message' => 'Unsupported parameter when creating a Checkout Session.',
                    ]]), 400, ['Request-Id' => 'req_fixture']];
                }

                $this->session = [
                    'id' => 'cs_test_abjad', 'object' => 'checkout.session', 'livemode' => false,
                    'mode' => 'payment', 'amount_total' => $params['line_items'][0]['price_data']['unit_amount'], 'currency' => 'usd',
                    'client_reference_id' => $params['client_reference_id'], 'metadata' => $params['metadata'],
                    'status' => 'open', 'payment_status' => 'unpaid', 'expires_at' => now()->addDay()->timestamp,
                    'url' => 'https://checkout.stripe.com/c/pay/cs_test_abjad',
                ];
                if ($this->interrupt) {
                    throw new ApiConnectionException('Interrupted test');
                }
            }
            if (str_ends_with($url, '/expire')) {
                $this->session['status'] = 'expired';
            }

            return [json_encode($this->session), 200, []];
        });
        ApiRequestor::setHttpClient($transport);
    }

    protected function tearDown(): void
    {
        ApiRequestor::setHttpClient($this->original);
        parent::tearDown();
    }

    private function start()
    {
        return $this->actingAs($this->user, 'student')->postJson('/api/student/checkout', [
            'plan_id' => $this->plan->id, 'amount' => 1, 'currency' => 'jod', 'user_id' => 9123,
        ]);
    }

    private function paid(): void
    {
        $this->session['status'] = 'complete';
        $this->session['payment_status'] = 'paid';
        $this->session['payment_intent'] = [
            'object' => 'payment_intent', 'id' => 'pi_abjad', 'status' => 'succeeded',
            'livemode' => false, 'currency' => 'usd', 'amount_received' => 4800,
            'latest_charge' => [
                'object' => 'charge', 'id' => 'ch_abjad', 'paid' => true, 'amount_refunded' => 0,
                'disputed' => false, 'created' => now()->timestamp,
            ],
        ];
    }

    private function webhook(string $id = 'evt_abjad', int $age = 0, bool $valid = true)
    {
        $payload = json_encode([
            'id' => $id, 'object' => 'event', 'livemode' => false,
            'type' => 'checkout.session.'.($this->session['status'] === 'expired' ? 'expired' : 'completed'),
            'data' => ['object' => $this->session],
        ]);
        $time = time() - $age;
        $sig = hash_hmac('sha256', $time.'.'.$payload, $valid ? 'whsec_fixture' : 'wrong');

        return $this->call('POST', '/api/webhooks/stripe', [], [], [], [
            'CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json',
            'HTTP_STRIPE_SIGNATURE' => 't='.$time.',v1='.$sig,
        ], $payload);
    }

    public function test_card_checkout_is_quoted_on_server_and_reuses_open_session(): void
    {
        $this->getJson('/api/plans')->assertJsonPath('billing_mode', 'stripe_sandbox');
        $id = $this->start()->assertOk()->assertJsonPath('data.status', 'open')->json('data.id');
        $this->start()->assertOk()->assertJsonPath('data.id', $id);
        $this->assertSame('get', strtolower($this->calls[1]['method']));
        $request = $this->calls[0]['params'];
        $this->assertSame(4800, $request['line_items'][0]['price_data']['unit_amount']);
        $this->assertSame('usd', $request['line_items'][0]['price_data']['currency']);
        $this->assertArrayNotHasKey('payment_method_types', $request);
        $this->assertSame(['card'], $request['allowed_payment_method_types']);
        $this->assertSame('payment', $request['mode']);
        $this->assertSame('http://localhost:5173/student/checkout/'.$id, $request['success_url']);
        $this->assertSame($request['success_url'], $request['cancel_url']);
        $this->getJson('/api/student/checkout')->assertJsonPath('data.id', $id);
        $this->assertDatabaseCount('checkout_attempts', 1);
        $this->assertDatabaseCount('subscriptions', 0);
        $this->assertDatabaseCount('payments', 0);
    }

    public function test_rejected_session_creation_releases_the_student_for_a_new_attempt(): void
    {
        $this->rejectNextCreate = true;
        $failed = $this->start()->assertOk()->assertJsonPath('data.status', 'failed')
            ->assertJsonPath('data.url', null)->json('data.id');
        $this->assertDatabaseHas('checkout_attempts', [
            'id' => $failed, 'reserved_by' => null, 'session_id' => null, 'subscription_id' => null,
        ]);

        $open = $this->start()->assertOk()->assertJsonPath('data.status', 'open')->json('data.id');
        $this->assertNotSame($failed, $open);
        $this->assertDatabaseCount('checkout_attempts', 2);
        $this->assertDatabaseCount('subscriptions', 0);
        $this->assertDatabaseCount('payments', 0);
    }

    public function test_webhooks_and_browser_return_fulfill_exactly_once_and_update_histories(): void
    {
        $this->travelTo(now()->parse('2028-02-29 09:00:00'));
        $id = $this->start()->assertOk()->json('data.id');
        $this->paid();
        $this->webhook()->assertNoContent();
        $this->webhook()->assertNoContent();
        $this->webhook('evt_later')->assertNoContent();
        $this->postJson('/api/student/checkout/'.$id.'/sync')->assertJsonPath('data.status', 'paid');
        $this->assertDatabaseCount('payments', 1);
        $this->assertDatabaseCount('subscriptions', 1);
        $this->assertDatabaseHas('subscriptions', [
            'user_id' => $this->user->id, 'status' => 'active', 'auto_renew' => false,
            'starts_at' => '2028-02-29 09:00:00', 'ends_at' => '2029-02-28 09:00:00',
            'provider_subscription_id' => null,
        ]);
        $this->assertDatabaseHas('payments', ['amount' => 48, 'currency' => 'USD', 'transaction_id' => 'pi_abjad', 'status' => 'paid']);
        $this->assertDatabaseHas('checkout_attempts', ['id' => $id, 'event_id' => 'evt_abjad', 'reserved_by' => null]);
        $this->getJson('/api/student/payments')->assertJsonPath('data.data.0.transaction_id', 'pi_abjad');
        $this->start()->assertStatus(409);
        Auth::forgetGuards();
        $this->actingAs(User::factory()->create()->fresh(), 'student')->getJson('/api/student/payments')->assertJsonPath('data.total', 0);
        Auth::forgetGuards();
        $this->actingAs($this->admin(), 'admin')->getJson('/api/admin/payments')->assertJsonPath('data.total', 1);
        $this->postJson('/api/student/checkout', ['plan_id' => $this->plan->id])->assertForbidden();
        $this->postJson('/api/admin/checkout')->assertNotFound();
    }

    public function test_invalid_signature_old_timestamp_and_return_url_cannot_grant_access(): void
    {
        $id = $this->start()->assertOk()->json('data.id');
        $this->postJson('/api/student/checkout/'.$id.'/sync', ['status' => 'paid'])->assertJsonPath('data.status', 'open');
        $this->paid();
        $this->webhook(valid: false)->assertStatus(400);
        $this->webhook(age: 700)->assertStatus(400);
        $this->getJson('/api/student/checkout/'.$id)->assertJsonPath('data.status', 'open');
        $this->assertDatabaseCount('subscriptions', 0);
    }

    public function test_other_students_cannot_access_or_cancel_an_attempt(): void
    {
        $this->postJson('/api/student/checkout')->assertUnauthorized();
        $id = $this->start()->assertOk()->json('data.id');
        Auth::forgetGuards();
        $this->actingAs(User::factory()->create()->fresh(), 'student');
        $this->getJson('/api/student/checkout/'.$id)->assertNotFound();
        $this->postJson('/api/student/checkout/'.$id.'/sync')->assertNotFound();
        $this->postJson('/api/student/checkout/'.$id.'/cancel')->assertNotFound();
        $this->getJson('/api/student/checkout')->assertJsonPath('data', null);
    }

    public function test_free_plan_waits_for_confirmed_expiry_and_never_creates_a_payment(): void
    {
        $free = $this->plan->replicate();
        $free->price = 0;
        $free->save();
        $id = $this->start()->assertOk()->json('data.id');
        $this->postJson('/api/student/subscriptions', ['plan_id' => $free->id])->assertStatus(409);
        $this->postJson('/api/student/checkout/'.$id.'/cancel')->assertJsonPath('data.status', 'expired');
        $this->postJson('/api/student/checkout', ['plan_id' => $free->id])->assertStatus(422);
        $this->postJson('/api/student/subscriptions', ['plan_id' => $free->id])->assertCreated();
        $this->assertDatabaseCount('payments', 0);
    }

    public function test_only_sandbox_can_start_and_demo_path_is_blocked_even_with_missing_config(): void
    {
        $this->actingAs($this->user, 'student');
        $this->postJson('/api/student/subscriptions', ['plan_id' => $this->plan->id])->assertStatus(402);
        foreach (['', 'sk_live_fixture'] as $key) {
            config(['services.stripe.secret' => $key]);
            $this->start()->assertStatus(503);
            $this->postJson('/api/student/subscriptions', ['plan_id' => $this->plan->id])->assertStatus(402);
        }
        config(['services.stripe.secret' => 'sk_test_fixture']);
        app()->instance('env', 'production');
        $this->start()->assertStatus(503);
        $this->assertCount(0, $this->calls);
    }

    public function test_pending_manual_request_blocks_purchase_and_cannot_be_used_for_paid_activation(): void
    {
        $sub = new Subscription;
        $sub->forceFill(['user_id' => $this->user->id, 'plan_id' => $this->plan->id, 'status' => 'pending',
            'starts_at' => now(), 'ends_at' => now(), 'auto_renew' => false])->save();
        $this->start()->assertStatus(409);
        Auth::forgetGuards();
        $this->actingAs($this->admin(), 'admin')->patchJson('/api/admin/subscription-requests/'.$sub->id,
            ['decision' => 'activate'])->assertStatus(402);
        $this->assertSame('pending', $sub->fresh()->status);
    }

    public function test_wrong_amount_is_quarantined_without_an_access_grant(): void
    {
        $this->start()->assertOk();
        $this->paid();
        $this->session['amount_total'] = 4700;
        $this->webhook()->assertNoContent();
        $this->assertDatabaseHas('checkout_attempts', ['status' => 'review', 'reserved_by' => $this->user->id]);
        $this->assertDatabaseCount('subscriptions', 0);
        $this->assertDatabaseCount('payments', 0);
    }

    public function test_charge_refunded_before_confirmation_is_held_for_review(): void
    {
        $this->start()->assertOk();
        $this->paid();
        $this->session['payment_intent']['latest_charge']['amount_refunded'] = 4800;
        $this->webhook()->assertNoContent();
        $this->assertDatabaseHas('checkout_attempts', ['review_reason' => 'payment_mismatch']);
        $this->assertDatabaseCount('subscriptions', 0);
    }

    public function test_reconciliation_recovers_a_missed_webhook(): void
    {
        $this->start()->assertOk();
        $this->paid();
        $this->travel(6)->minutes();
        $this->artisan('abjad:reconcile-checkout')->assertSuccessful();
        $this->assertDatabaseCount('subscriptions', 1);
        $this->assertDatabaseCount('payments', 1);
    }

    public function test_retry_after_an_interrupted_response_uses_the_same_idempotency_key(): void
    {
        $this->interrupt = true;
        $this->start()->assertStatus(503);
        $this->interrupt = false;
        $id = $this->start()->assertOk()->json('data.id');
        foreach ($this->calls as $call) {
            $this->assertStringContainsString('abjad-checkout-'.$id, implode(' ', $call['headers']));
        }
        $this->assertDatabaseCount('checkout_attempts', 1);
    }

    public function test_expired_event_releases_the_reservation(): void
    {
        $this->start()->assertOk();
        $this->session['status'] = 'expired';
        $this->webhook()->assertNoContent();
        $this->assertDatabaseHas('checkout_attempts', ['reserved_by' => null, 'status' => 'expired']);
        $this->assertDatabaseCount('payments', 0);
    }

    public function test_unsupported_currency_and_inactive_plan_do_not_reach_stripe(): void
    {
        $this->plan->currency = 'JOD';
        $this->plan->save();
        $this->start()->assertStatus(422);
        $this->plan->is_active = false;
        $this->plan->save();
        $this->start()->assertNotFound();
        $this->assertCount(0, $this->calls);
    }

    public function test_paid_session_wins_if_the_student_tries_to_cancel_after_paying(): void
    {
        $id = $this->start()->assertOk()->json('data.id');
        $this->paid();
        $this->postJson('/api/student/checkout/'.$id.'/cancel')->assertJsonPath('data.status', 'paid');
        $this->webhook()->assertNoContent();
        $this->assertDatabaseCount('payments', 1);
        $this->assertDatabaseCount('subscriptions', 1);
    }

    public function test_incomplete_payment_does_not_grant_access_until_stripe_confirms_it(): void
    {
        $id = $this->start()->assertOk()->json('data.id');
        $this->session['status'] = 'complete';
        $this->webhook()->assertNoContent();
        $this->assertDatabaseCount('payments', 0);
        $this->assertDatabaseCount('subscriptions', 0);
        $this->paid();
        $this->postJson('/api/student/checkout/'.$id.'/sync')->assertJsonPath('data.status', 'paid');
        $this->assertDatabaseCount('payments', 1);
    }

    public function test_changed_plan_preserves_original_quote_and_flags_successful_charge(): void
    {
        $this->start()->assertOk();
        $this->plan->price = '60.00';
        $this->plan->save();
        $this->paid();
        $this->webhook()->assertNoContent();
        $attempt = CheckoutAttempt::sole();
        $this->assertSame('review', $attempt->status);
        $this->assertSame('48.00', $attempt->amount());
        $this->assertSame('pi_abjad', $attempt->payment_intent_id);
        $this->assertDatabaseCount('subscriptions', 0);
    }

    public function test_inactive_user_is_not_granted_access_while_checkout_is_open(): void
    {
        $this->start()->assertOk();
        $this->user->status = 'suspended';
        $this->user->save();
        $this->paid();
        $this->webhook()->assertNoContent();
        $this->assertDatabaseHas('checkout_attempts', ['status' => 'review']);
        $this->assertDatabaseCount('subscriptions', 0);
    }

    public function test_uncertain_creation_is_not_replayed_after_the_idempotency_window(): void
    {
        $this->interrupt = true;
        $this->start()->assertStatus(503);
        $this->travel(25)->hours();
        $this->start()->assertOk()->assertJsonPath('data.status', 'review');
        $this->assertCount(1, $this->calls);
    }

    public function test_fractions_are_converted_to_cents_without_rounding_and_months_do_not_overflow(): void
    {
        $this->plan->price = '19.99';
        $this->plan->billing_cycle = 'monthly';
        $this->plan->save();
        $this->travelTo(now()->parse('2028-01-31 10:00:00'));
        $this->start()->assertOk()->assertJsonPath('data.amount', '19.99');
        $this->assertSame(1999, $this->calls[0]['params']['line_items'][0]['price_data']['unit_amount']);
        $this->paid();
        $this->session['payment_intent']['amount_received'] = 1999;
        $this->webhook()->assertNoContent();
        $this->assertDatabaseHas('subscriptions', ['ends_at' => '2028-02-29 10:00:00']);
        $this->assertDatabaseHas('payments', ['amount' => 19.99]);
    }

    private function admin(): Admin
    {
        $admin = (new Admin)->forceFill(['name' => 'Test', 'email' => 'admin@example.test', 'password' => 'fixture']);
        $admin->save();

        return $admin;
    }
}
