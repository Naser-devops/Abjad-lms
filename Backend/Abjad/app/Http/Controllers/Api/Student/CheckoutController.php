<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Models\CheckoutAttempt;
use App\Services\Billing\CheckoutService;
use Illuminate\Http\Request;

class CheckoutController extends Controller
{
    public function __construct(private CheckoutService $checkout) {}

    public function start(Request $request)
    {
        $data = $request->validate(['plan_id' => 'required|integer|min:1']);
        $attempt = $this->checkout->reserve($request->user(), (int) $data['plan_id']);

        return $this->respond($this->checkout->sync($attempt));
    }

    public function pending(Request $request)
    {
        $attempt = CheckoutAttempt::where('reserved_by', $request->user()->id)->first();

        return $this->respond($attempt ? $this->checkout->result($attempt) : null);
    }

    public function show(Request $request, CheckoutAttempt $attempt)
    {
        abort_unless($attempt->user_id === $request->user()->id, 404);

        return $this->respond($this->checkout->result($attempt));
    }

    public function sync(Request $request, CheckoutAttempt $attempt)
    {
        abort_unless($attempt->user_id === $request->user()->id, 404);

        return $this->respond($this->checkout->sync($attempt));
    }

    public function cancel(Request $request, CheckoutAttempt $attempt)
    {
        abort_unless($attempt->user_id === $request->user()->id, 404);

        return $this->respond($this->checkout->sync($attempt, cancel: true));
    }

    private function respond(?array $data)
    {
        return response()->json(['success' => true, 'data' => $data])->header('Cache-Control', 'no-store');
    }
}
