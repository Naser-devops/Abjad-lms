<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class EnsureAccountActive
{
    public function handle(Request $request, Closure $next)
    {
        if ($request->user()?->status !== 'active') {
            return response()->json(['success' => false, 'message' => 'Account is suspended.'], 403);
        }

        return $next($request);
    }
}
