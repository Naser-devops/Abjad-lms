<?php

namespace App\Services\Instructor;

use App\Models\Instructor;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class GoogleOAuth
{
    public function redirect(Request $request)
    {
        $config = config('services.google');
        abort_unless($config['client_id'] && $config['client_secret'] && $config['redirect_uri'], 503, 'Google login is not configured.');
        $state = Str::random(64);
        $request->session()->put('google_state', $state);

        return redirect()->away('https://accounts.google.com/o/oauth2/v2/auth?'.http_build_query([
            'client_id' => $config['client_id'],
            'redirect_uri' => $config['redirect_uri'],
            'response_type' => 'code',
            'scope' => 'openid email profile',
            'state' => $state,
        ]));
    }

    public function account(Request $request): Instructor
    {
        // Consume the session state once, including on failed callbacks.
        $state = $request->session()->pull('google_state');
        $validState = is_string($state) && is_string($request->query('state')) && hash_equals($state, $request->query('state'));
        abort_unless($validState && is_string($request->query('code')) && $request->filled('code'), 403, 'Invalid Google session.');
        $config = config('services.google');
        try {
            $token = Http::timeout(10)->asForm()->post('https://oauth2.googleapis.com/token', [
                'code' => $request->input('code'),
                'client_id' => $config['client_id'],
                'client_secret' => $config['client_secret'],
                'redirect_uri' => $config['redirect_uri'],
                'grant_type' => 'authorization_code',
            ]);
            abort_unless($token->successful() && $token->json('access_token'), 401, 'Google authorization failed.');
            $profile = Http::timeout(10)->withToken($token->json('access_token'))->get('https://openidconnect.googleapis.com/v1/userinfo');
        } catch (ConnectionException) {
            abort(503, 'Google is unavailable.');
        }
        abort_unless($profile->successful() && $profile->json('email_verified') === true, 403, 'Google verification failed.');
        $data = Validator::make($profile->json() ?? [], [
            'sub' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'name' => 'required|string|max:100',
        ])->validate();
        // The stable Google subject identifies returning users.
        $account = Instructor::withTrashed()->where('google_id', $data['sub'])->first();
        if ($account) {
            abort_if($account->trashed() || $account->status !== 'active', 403, 'Account unavailable.');

            return $account;
        }
        // Never link an existing password account by email.
        Validator::make($data, ['email' => 'unique:instructors,email|unique:admins,email|unique:users,email'])->validate();
        $account = new Instructor(['name' => $data['name']]);
        $account->email = $data['email'];
        $account->google_id = $data['sub'];
        $account->save();

        return $account;
    }
}
