<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\Payment;
use App\Models\Subscription;
use App\Models\SubscriptionPlan;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;

class BillingController extends Controller
{
    // Demo plans start immediately. Real paid plans require a verified payment.
    public function requestPlan(Request $request)
    {
        $data = $request->validate(['plan_id' => 'required|integer']);

        return DB::transaction(function () use ($request, $data) {
            $user = User::lockForUpdate()->findOrFail($request->user()->id);
            $plan = SubscriptionPlan::where('is_active', true)->lockForUpdate()->findOrFail($data['plan_id']);
            abort_if($user->subscriptions()->where('status', 'pending')->exists()
                || $this->hasAccessPeriod($user), 409, 'A request or subscription already exists.');
            abort_unless($this->canActivateWithoutPayment($plan), 402, 'Payment verification is required.');

            $subscription = new Subscription;
            $subscription->plan_id = $plan->id;
            $start = now();
            $subscription->starts_at = $start;
            $subscription->ends_at = $this->periodEnd($start, $plan);
            $subscription->auto_renew = false;
            $subscription->status = 'active';
            $user->subscriptions()->save($subscription);

            return response()->json(['success' => true, 'data' => $subscription], 201);
        });
    }

    private function canActivateWithoutPayment(SubscriptionPlan $plan): bool
    {
        // Priced plans are simulated only in local/testing environments. Production
        // must verify payment before activating any paid plan.
        return ($plan->price !== null && (float) $plan->price === 0.0)
            || app()->environment('local', 'testing');
    }

    private function periodEnd(Carbon $start, SubscriptionPlan $plan): Carbon
    {
        return $plan->billing_cycle === 'yearly'
            ? $start->copy()->addYearNoOverflow() : $start->copy()->addMonthNoOverflow();
    }

    private function hasAccessPeriod(User $user): bool
    {
        return $user->subscriptions()->whereIn('status', ['active', 'trialing'])
            ->where('ends_at', '>', now())
            ->where(fn ($q) => $q->where('status', 'active')->orWhereNull('trial_ends_at')
                ->orWhere('trial_ends_at', '>', now()))->exists();
    }

    private function manualRequests()
    {
        return Subscription::where('status', 'pending')->whereNull('provider_subscription_id')
            ->where('auto_renew', false)->whereColumn('starts_at', 'ends_at');
    }

    public function pending()
    {
        $requests = $this->manualRequests()
            ->with(['user:id,name,email,status', 'subscriptionPlan:id,name,billing_cycle,price,currency,is_active'])
            ->orderBy('id')->paginate(10);

        return response()->json(['success' => true, 'data' => $requests]);
    }

    // The admin route provides manual provisioning only. No payment is created here.
    public function review(Request $request, Subscription $subscription)
    {
        $data = $request->validate(['decision' => 'required|in:activate,decline']);

        return DB::transaction(function () use ($subscription, $data) {
            $user = User::withTrashed()->lockForUpdate()->findOrFail($subscription->user_id);
            $pending = $this->manualRequests()->lockForUpdate()->find($subscription->id);
            abort_unless($pending, 409, 'This request is no longer pending.');
            if ($data['decision'] === 'activate') {
                $plan = SubscriptionPlan::lockForUpdate()->findOrFail($pending->plan_id);
                abort_if($user->trashed() || $user->status !== 'active' || ! $plan->is_active
                    || $this->hasAccessPeriod($user), 409, 'Check the account, plan and existing subscriptions.');
                abort_unless($this->canActivateWithoutPayment($plan), 402, 'Payment verification is required.');
                $start = now();
                $pending->starts_at = $start;
                $pending->ends_at = $this->periodEnd($start, $plan);
                $pending->status = 'active';
            } else {
                $pending->status = 'cancelled';
                $pending->cancelled_at = now();
            }
            $pending->save();

            return response()->json(['success' => true, 'data' => $pending]);
        });
    }

    // Administrative history includes active subscriptions and legacy requests.
    public function records(Request $request)
    {
        $request->validate(['page' => 'nullable|integer|min:1']);
        $records = Subscription::with(['user:id,name,email', 'subscriptionPlan:id,name,billing_cycle'])
            ->orderByDesc('created_at')->orderByDesc('id')->paginate(10);

        return response()->json(['success' => true, 'data' => $records]);
    }

    public function subscriptions(Request $request)
    {
        $data = $request->validate(['status' => 'nullable|in:pending,trialing,active,past_due,expired,cancelled', 'sort_by' => 'nullable|in:id,starts_at,ends_at,created_at', 'sort_dir' => 'nullable|in:asc,desc', 'page' => 'nullable|integer|min:1', 'per_page' => 'nullable|integer|min:1|max:100']);
        $query = Subscription::where('user_id', $request->user()->id)->with('subscriptionPlan:id,name,price,currency,billing_cycle');
        if (isset($data['status'])) {
            $query->where('status', $data['status']);
        }
        $query->orderBy($data['sort_by'] ?? 'created_at', $data['sort_dir'] ?? 'desc')->orderBy('id');

        return response()->json(['success' => true, 'data' => $query->paginate($data['per_page'] ?? 10)->withQueryString()]);
    }

    public function payments(Request $request)
    {
        $data = $request->validate(['status' => 'nullable|in:pending,paid,failed,refunded', 'payment_method' => 'nullable|in:stripe,paypal', 'date_from' => 'nullable|date', 'date_to' => 'nullable|date|after_or_equal:date_from', 'sort_by' => 'nullable|in:id,amount,paid_at,created_at', 'sort_dir' => 'nullable|in:asc,desc', 'page' => 'nullable|integer|min:1', 'per_page' => 'nullable|integer|min:1|max:100']);
        $query = Payment::query()->with('subscription:id,user_id,plan_id');
        if (! ($request->user() instanceof Admin)) {
            $query->whereHas('subscription', fn ($q) => $q->where('user_id', $request->user()->id));
        }
        if (isset($data['status'])) {
            $query->where('status', $data['status']);
        }
        if (isset($data['payment_method'])) {
            $query->where('payment_method', $data['payment_method']);
        }
        if (isset($data['date_from'])) {
            $query->whereDate('created_at', '>=', $data['date_from']);
        }
        if (isset($data['date_to'])) {
            $query->whereDate('created_at', '<=', $data['date_to']);
        }
        $query->orderBy($data['sort_by'] ?? 'created_at', $data['sort_dir'] ?? 'desc')->orderBy('id');

        return response()->json(['success' => true, 'data' => $query->paginate($data['per_page'] ?? 10)->withQueryString()]);
    }
}
