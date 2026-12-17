<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\Payment;
use App\Models\Subscription;
use App\Models\SubscriptionPlan;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class BillingController extends Controller
{
    public function plans(Request $request)
    {
        $data = $request->validate(['search' => 'nullable|string|max:200', 'billing_cycle' => 'nullable|in:monthly,yearly', 'sort_by' => 'nullable|in:id,name,price,created_at', 'sort_dir' => 'nullable|in:asc,desc', 'page' => 'nullable|integer|min:1', 'per_page' => 'nullable|integer|min:1|max:100']);
        $query = SubscriptionPlan::query();
        if (! (Auth::guard('sanctum')->user() instanceof Admin)) {
            $query->where('is_active', true);
        }
        if (! empty($data['search'])) {
            $query->where('name', 'like', '%'.$data['search'].'%');
        }
        if (isset($data['billing_cycle'])) {
            $query->where('billing_cycle', $data['billing_cycle']);
        }
        $query->orderBy($data['sort_by'] ?? 'price', $data['sort_dir'] ?? 'asc')->orderBy('id');

        return response()->json(['success' => true, 'data' => $query->paginate($data['per_page'] ?? 10)->withQueryString()]);
    }

    public function showPlan(SubscriptionPlan $plan)
    {
        if (! $plan->is_active && ! (Auth::guard('sanctum')->user() instanceof Admin)) {
            abort(404);
        }

        return response()->json(['success' => true, 'data' => $plan]);
    }

    public function storePlan(Request $request)
    {
        $data = $request->validate(['name' => 'required|string|max:100', 'description' => 'nullable|string', 'billing_cycle' => 'required|in:monthly,yearly', 'price' => 'required|numeric|min:0', 'currency' => 'nullable|string|size:3', 'is_active' => 'nullable|boolean']);
        $plan = new SubscriptionPlan($data);
        $plan->price = $data['price'];
        $plan->currency = $data['currency'] ?? 'USD';
        $plan->is_active = $data['is_active'] ?? true;
        $plan->save();

        return response()->json(['success' => true, 'data' => $plan], 201);
    }

    public function updatePlan(Request $request, SubscriptionPlan $plan)
    {
        $data = $request->validate(['name' => 'sometimes|required|string|max:100', 'description' => 'nullable|string', 'billing_cycle' => 'sometimes|required|in:monthly,yearly', 'price' => 'sometimes|required|numeric|min:0', 'currency' => 'sometimes|required|string|size:3', 'is_active' => 'sometimes|boolean']);
        $plan->fill($data);
        foreach (['price', 'currency', 'is_active'] as $field) {
            if (array_key_exists($field, $data)) {
                $plan->$field = $data[$field];
            }
        }
        $plan->save();

        return response()->json(['success' => true, 'data' => $plan]);
    }

    public function deletePlan(SubscriptionPlan $plan)
    {
        if ($plan->subscriptions()->exists()) {
            return response()->json(['success' => false, 'message' => 'Plan has subscriptions.'], 409);
        }
        $plan->delete();

        return response()->noContent();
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
