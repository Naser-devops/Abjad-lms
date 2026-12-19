<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\SubscriptionPlan;
use App\Services\Billing\StripeGateway;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class PlanController extends Controller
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

        return response()->json(['success' => true, 'billing_mode' => StripeGateway::mode(), 'data' => $query->paginate($data['per_page'] ?? 10)->withQueryString()]);
    }

    public function showPlan(SubscriptionPlan $plan)
    {
        if (! $plan->is_active && ! (Auth::guard('sanctum')->user() instanceof Admin)) {
            abort(404);
        }

        return response()->json(['success' => true, 'data' => $plan]);
    }
}
