<?php

namespace App\Http\Middleware;

use App\Models\Admin;
use App\Models\Instructor;
use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class EnsureRole
{
    public function handle(Request $request, Closure $next, string $role)
    {
        $activeSessions = 0;
        foreach (['student', 'instructor', 'admin'] as $guard) {
            if (Auth::guard($guard)->check()) {
                $activeSessions++;
            }
        }
        if ($activeSessions !== 1) {
            return response()->json(['success' => false, 'message' => 'Please sign in again.'], 401);
        }

        $model = match ($role) {
            'student' => User::class,
            'instructor' => Instructor::class,
            'admin' => Admin::class,
        };
        if (! $request->user() instanceof $model) {
            return response()->json(['success' => false, 'message' => 'Forbidden.'], 403);
        }

        return $next($request);
    }
}
