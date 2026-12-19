<?php

namespace App\Services\Student;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class GoogleOAuth
{
    public function redirect(Request $request, string $stateKey, ?string $redirectUri): RedirectResponse
    {
        $config = config('services.google');
        abort_unless($config['client_id'] && $config['client_secret'] && $redirectUri, 503, 'Google login is not configured.');
        $state = Str::random(64);
        $request->session()->put($stateKey, $state);

        return redirect()->away('https://accounts.google.com/o/oauth2/v2/auth?'.http_build_query([
            'client_id' => $config['client_id'],
            'redirect_uri' => $redirectUri,
            'response_type' => 'code',
            'scope' => 'openid email profile',
            'state' => $state,
        ]));
    }

    public function profile(Request $request, string $stateKey, ?string $redirectUri): array
    {
        $state = $request->session()->pull($stateKey);
        $returnedState = $request->query('state');
        $code = $request->query('code');
        abort_unless(is_string($state) && is_string($returnedState) && hash_equals($state, $returnedState)
            && is_string($code) && $code !== '', 403, 'Invalid Google session.');

        $config = config('services.google');
        try {
            $token = Http::timeout(10)->asForm()->post('https://oauth2.googleapis.com/token', [
                'code' => $code,
                'client_id' => $config['client_id'],
                'client_secret' => $config['client_secret'],
                'redirect_uri' => $redirectUri,
                'grant_type' => 'authorization_code',
            ]);
            $accessToken = $token->json('access_token');
            abort_unless($token->successful() && is_string($accessToken) && $accessToken !== '', 401, 'Google authorization failed.');
            $profile = Http::timeout(10)->withToken($accessToken)->get('https://openidconnect.googleapis.com/v1/userinfo');
        } catch (ConnectionException) {
            abort(503, 'Google is unavailable.');
        }

        abort_unless($profile->successful() && $profile->json('email_verified') === true, 403, 'Google verification failed.');

        return Validator::make($profile->json(), [
            'sub' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'name' => 'required|string|max:100',
        ])->validate();
    }
}
