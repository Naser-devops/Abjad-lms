<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\Instructor;
use App\Models\Level;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AuthController extends Controller
{
    public function registerStudent(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'email' => 'required|email|max:255|unique:users,email',
            'password' => 'required|string|min:8|confirmed',
            'phone' => 'nullable|string|max:30',
            'nationality' => 'nullable|string|max:100',
            'native_language' => 'nullable|string|max:100',
        ]);
        $level = Level::orderBy('sort_order')->first();
        if (! $level) {
            return response()->json(['success' => false, 'message' => 'An initial level must be created first.'], 409);
        }
        $student = new User($data);
        $student->email = $data['email'];
        $student->password = $data['password'];
        $student->level_id = $level->id;
        $student->save();

        return response()->json(['success' => true, 'data' => $student->fresh()], 201);
    }

    public function registerInstructor(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'email' => 'required|email|max:255|unique:instructors,email',
            'password' => 'required|string|min:8|confirmed',
            'phone' => 'required|string|max:30',
            'specialization' => 'required|string|max:255',
            'experience_years' => 'required|integer|min:0',
            'qualification' => 'required|string|max:255',
            'cv' => 'required|string|max:255',
            'certificates' => 'required|array',
            'certificates.*' => 'string|max:500',
            'bio' => 'nullable|string',
        ]);
        $instructor = new Instructor($data);
        $instructor->email = $data['email'];
        $instructor->password = $data['password'];
        $instructor->cv = $data['cv'];
        $instructor->certificates = $data['certificates'];
        $instructor->save();

        return response()->json(['success' => true, 'data' => $instructor->fresh()], 201);
    }

    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
            'role' => 'required|in:student,instructor,admin',
        ]);
        if (! $request->hasSession()) {
            return response()->json(['success' => false, 'message' => 'Start a stateful SPA session first.'], 419);
        }
        $guard = $data['role'];
        if (! Auth::guard($guard)->attempt(['email' => $data['email'], 'password' => $data['password']])) {
            return response()->json(['success' => false, 'message' => 'Invalid credentials.'], 401);
        }
        $account = Auth::guard($guard)->user();
        if (($guard === 'student' || $guard === 'instructor') && $account->status !== 'active') {
            Auth::guard($guard)->logout();

            return response()->json(['success' => false, 'message' => 'Account is suspended.'], 403);
        }
        // One browser session represents one role, even if another role was logged in before.
        foreach (['student', 'instructor', 'admin', 'web'] as $otherGuard) {
            if ($otherGuard !== $guard) {
                Auth::guard($otherGuard)->logout();
                $request->session()->forget('password_hash_'.$otherGuard);
            }
        }
        $request->session()->regenerate();

        return response()->json(['success' => true, 'data' => ['role' => $guard, 'account' => $account]]);
    }

    public function me(Request $request)
    {
        return response()->json(['success' => true, 'data' => $request->user()]);
    }

    public function updateProfile(Request $request)
    {
        $account = $request->user();
        $rules = ['name' => 'sometimes|required|string|max:100', 'image' => 'nullable|string|max:255'];
        if ($account instanceof User) {
            $rules += ['phone' => 'nullable|string|max:30', 'nationality' => 'nullable|string|max:100', 'native_language' => 'nullable|string|max:100'];
        }
        if ($account instanceof Instructor) {
            $rules += ['phone' => 'sometimes|required|string|max:30', 'bio' => 'nullable|string', 'specialization' => 'sometimes|required|string|max:255', 'qualification' => 'sometimes|required|string|max:255', 'experience_years' => 'sometimes|integer|min:0'];
        }
        $account->update($request->validate($rules));

        return response()->json(['success' => true, 'data' => $account->fresh()]);
    }

    public function logout(Request $request)
    {
        $role = match (true) {
            $request->user() instanceof User => 'student',
            $request->user() instanceof Instructor => 'instructor',
            $request->user() instanceof Admin => 'admin',
        };
        Auth::guard($role)->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->noContent();
    }
}
