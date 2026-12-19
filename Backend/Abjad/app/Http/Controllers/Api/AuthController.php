<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Instructor\RegistrationRequest;
use App\Http\Resources\Instructor\ProfileResource;
use App\Models\Admin;
use App\Models\Instructor;
use App\Models\Level;
use App\Models\User;
use App\Services\Instructor\GoogleOAuth;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;

class AuthController extends Controller
{
    public function registerStudent(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'email' => 'required|email|max:255|unique:users,email|unique:instructors,email|unique:admins,email',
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

    public function registerInstructor(RegistrationRequest $request)
    {
        $data = $request->validated();
        $instructor = new Instructor($data);
        $instructor->email = $data['email'];
        $instructor->password = $data['password'];
        $instructor->save();

        return response()->json(['success' => true, 'data' => new ProfileResource($instructor->fresh())], 201);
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
        $this->startSession($request, $guard);

        return response()->json(['success' => true, 'data' => ['role' => $guard, 'account' => $account]]);
    }

    public function googleRedirect(Request $request, GoogleOAuth $google)
    {
        return $google->redirect($request);
    }

    public function googleCallback(Request $request, GoogleOAuth $google)
    {
        $account = $google->account($request);
        Auth::guard('instructor')->login($account);
        $this->startSession($request, 'instructor');

        return redirect()->away(config('services.google.frontend'));
    }

    private function startSession(Request $request, string $guard): void
    {
        // One browser session represents one role, even if another role was logged in before.
        foreach (['student', 'instructor', 'admin', 'web'] as $otherGuard) {
            if ($otherGuard !== $guard) {
                Auth::guard($otherGuard)->logout();
                $request->session()->forget('password_hash_'.$otherGuard);
            }
        }
        $request->session()->regenerate();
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
            if ($request->file('image') !== null) {
                $rules['image'] = 'required|file|image|mimes:jpg,jpeg,png,webp|max:3072';
            }
        }

        $data = $request->validate($rules);
        $newImage = null;
        $oldImage = $account->image;
        if ($account instanceof User && $request->file('image') !== null) {
            $newImage = $request->file('image')->store('student/'.$account->id.'/profile', 'public');
            abort_unless($newImage, 500, 'Image could not be stored.');
            $data['image'] = $newImage;
        }
        try {
            $account->update($data);
        } catch (\Throwable $error) {
            if ($newImage) {
                Storage::disk('public')->delete($newImage);
            }
            throw $error;
        }
        // Only remove an image previously stored in this student's own folder.
        if ($account instanceof User && array_key_exists('image', $data) && $oldImage !== $data['image']) {
            $folder = 'student/'.$account->id.'/profile/';
            if (is_string($oldImage) && $oldImage === $folder.basename($oldImage)) {
                Storage::disk('public')->delete($oldImage);
            }
        }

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
