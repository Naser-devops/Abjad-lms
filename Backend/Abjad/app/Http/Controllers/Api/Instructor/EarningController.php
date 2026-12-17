<?php

namespace App\Http\Controllers\Api\Instructor;

use App\Http\Controllers\Controller;
use App\Services\Instructor\Funds;
use Illuminate\Http\Request;

// Display monthly earnings and balances in a single currency.
class EarningController extends Controller
{
    public function index(Request $request, Funds $funds)
    {
        $data = $request->validate(['currency' => 'regex:/^[A-Z]{3}$/D']);
        $currency = $data['currency'] ?? 'USD';
        $owner = $request->user();
        // Stored amounts already include the instructor's share.
        $history = $owner->instructorEarnings()->where('currency', $currency)->latest('period_month')->paginate(12);

        return ['success' => true, 'data' => $funds->summary($owner, $currency) + ['history' => $history]];
    }
}
