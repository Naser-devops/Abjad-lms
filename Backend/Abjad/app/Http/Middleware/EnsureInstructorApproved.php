<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class EnsureInstructorApproved
{
    public function handle(Request $request, Closure $next)
    {
        $instructor = $request->user();
        if (! $instructor || $instructor->status !== 'active' || $instructor->approval_status !== 'approved') {
            return response()->json(['success' => false, 'message' => 'Instructor approval is required.'], 403);
        }

        return $next($request);
    }
}
