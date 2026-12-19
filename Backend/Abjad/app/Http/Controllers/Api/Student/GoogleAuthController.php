<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Models\Level;
use App\Models\User;
use App\Services\Student\GoogleOAuth;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

class GoogleAuthController extends Controller
{
    public function redirect(Request $request, GoogleOAuth $google)
    {
        $page = $request->query('page') === 'register' ? '/register' : '/login';
        $course = $request->query('course');
        $course = is_string($course) && preg_match('#^/courses/[1-9][0-9]*\z#', $course) ? $course : null;
        $request->session()->put('student_google_return', compact('page', 'course'));

        try {
            return $google->redirect($request, 'student_google_state', config('services.google.student_redirect_uri'));
        } catch (HttpExceptionInterface $exception) {
            $request->session()->forget('student_google_return');

            return $this->studentGoogleReturn($page, $course, $exception->getStatusCode() === 503 ? 'unavailable' : 'failed');
        }
    }

    public function callback(Request $request, GoogleOAuth $google)
    {
        ['page' => $page, 'course' => $course] = $request->session()->pull('student_google_return', [
            'page' => '/login', 'course' => null,
        ]);

        try {
            $profile = $google->profile($request, 'student_google_state', config('services.google.student_redirect_uri'));
            $student = User::withTrashed()->where('google_id', $profile['sub'])->first();
            if (! $student) {
                $student = $this->createGoogleStudent($profile);
            }
            abort_if($student->trashed() || $student->status !== 'active', 403, 'Account unavailable.');
        } catch (ValidationException) {
            return $this->studentGoogleReturn($page, $course, 'failed');
        } catch (HttpExceptionInterface $exception) {
            $result = match ($exception->getStatusCode()) {
                409 => 'account-exists',
                503 => 'unavailable',
                default => 'failed',
            };

            return $this->studentGoogleReturn($page, $course, $result);
        }

        Auth::guard('student')->login($student);
        foreach (['instructor', 'admin', 'web'] as $guard) {
            Auth::guard($guard)->logout();
            $request->session()->forget('password_hash_'.$guard);
        }
        $request->session()->regenerate();

        return $this->studentGoogleReturn('/login', $course, 'signed-in');
    }

    private function createGoogleStudent(array $profile): User
    {
        abort_if(Validator::make($profile, ['email' => 'unique:users,email|unique:instructors,email|unique:admins,email'])->fails(),
            409, 'An account already uses this email.');
        $level = Level::orderBy('sort_order')->first();
        abort_unless($level, 503, 'An initial level must be created first.');

        $student = new User(['name' => $profile['name']]);
        $student->email = $profile['email'];
        $student->google_id = $profile['sub'];
        $student->level_id = $level->id;

        try {
            $student->save();
        } catch (UniqueConstraintViolationException) {
            $existing = User::withTrashed()->where('google_id', $profile['sub'])->first();
            abort_unless($existing, 409, 'An account already uses this email.');

            return $existing;
        }

        return $student->refresh();
    }

    private function studentGoogleReturn(string $page, ?string $course, string $result)
    {
        $frontend = rtrim(config('services.google.frontend'), '/');

        return redirect()->away($frontend.$page.'?'.http_build_query(['google' => $result, 'course' => $course]));
    }
}
