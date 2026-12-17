<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\Payment;
use App\Models\Subscription;
use Illuminate\Http\Request;

class BillingController extends Controller
{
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
