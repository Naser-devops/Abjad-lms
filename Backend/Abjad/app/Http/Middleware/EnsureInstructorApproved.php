<?php

namespace App\Http\Middleware;

use App\Models\Instructor;
use Closure;
use Illuminate\Http\Request;

class EnsureInstructorApproved
{
    // Local access never changes the application or overrides suspension.
    public static function allows(?Instructor $instructor): bool
    {
        if ($instructor?->status !== 'active') {
            return false;
        }
        if (app()->environment('local') && config('instructor.approval_required') === false) {
            return true;
        }

        return $instructor->application?->approval_status === 'approved';
    }

    public function handle(Request $request, Closure $next)
    {
        if (! self::allows($request->user())) {
            return response()->json(['success' => false, 'message' => 'Instructor approval is required.'], 403);
        }

        return $next($request);
    }
}
