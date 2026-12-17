<?php

namespace App\Http\Controllers\Api\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Instructor;
use App\Models\Withdrawal;
use App\Services\Instructor\Funds;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

// Reserve available funds without approving or transferring money.
class WithdrawalController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->validate(['currency' => 'regex:/^[A-Z]{3}$/D', 'page' => 'integer|min:1']);
        $query = $request->user()->withdrawals();
        if (isset($filters['currency'])) {
            $query->where('currency', $filters['currency']);
        }

        return ['success' => true, 'data' => $query->latest('requested_at')->orderByDesc('id')->paginate(15)];
    }

    public function show(Request $request, int $withdrawal)
    {
        return ['success' => true, 'data' => $request->user()->withdrawals()->findOrFail($withdrawal)];
    }

    public function store(Request $request, Funds $funds)
    {
        $data = $request->validate([
            'amount' => ['required', 'numeric', 'gt:0', 'regex:/^\d{1,10}(\.\d{1,2})?$/D'],
            'currency' => 'regex:/^[A-Z]{3}$/D',
            'status' => 'missing',
            'instructor_id' => 'missing',
        ]);

        return DB::transaction(function () use ($request, $data, $funds) {
            // Serialize balance checks and reservations for this account.
            $owner = Instructor::lockForUpdate()->findOrFail($request->user()->id);
            abort_unless($owner->status === 'active', 403);
            $currency = $data['currency'] ?? 'USD';
            $balance = $funds->summary($owner, $currency)['available_balance'];
            if (Funds::cents($data['amount']) > Funds::cents($balance)) {
                throw ValidationException::withMessages(['amount' => 'Insufficient available balance.']);
            }
            $withdrawal = new Withdrawal;
            $withdrawal->amount = $data['amount'];
            $withdrawal->currency = $currency;
            $withdrawal->status = 'pending';
            $owner->withdrawals()->save($withdrawal);

            return response()->json(['success' => true, 'data' => $withdrawal->refresh()], 201);
        });
    }
}
