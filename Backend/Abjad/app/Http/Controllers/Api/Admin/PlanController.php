<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\SubscriptionPlan;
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

        return response()->json(['success' => true, 'data' => $query->paginate($data['per_page'] ?? 10)->withQueryString()]);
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
}
