<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class TutorController extends Controller
{
    public function converse(Request $request)
    {
        $data = $request->validate([
            'message' => 'required|string|max:4000',
            'history' => 'nullable|array|max:20',
            'history.*.role' => 'required|in:user,model',
            'history.*.text' => 'required|string|max:4000',
        ]);
        $key = config('services.gemini.key');
        $model = config('services.gemini.model');
        if (! $key || ! $model || ! preg_match('/^[a-zA-Z0-9._-]+$/', $model)) {
            return response()->json(['success' => false, 'message' => 'Tutor is not configured.'], 503);
        }
        $contents = [];
        foreach ($data['history'] ?? [] as $turn) {
            $contents[] = ['role' => $turn['role'], 'parts' => [['text' => $turn['text']]]];
        }
        $contents[] = ['role' => 'user', 'parts' => [['text' => $data['message']]]];
        try {
            $response = Http::timeout(20)->withHeaders(['x-goog-api-key' => $key])->post("https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent", [
                'systemInstruction' => ['parts' => [['text' => 'You are a supportive Arabic language tutor. Answer questions about Arabic vocabulary, grammar, expressions, and conversation practice.']]],
                'contents' => $contents,
            ]);
        } catch (ConnectionException $exception) {
            return response()->json(['success' => false, 'message' => 'Tutor is temporarily unavailable.'], 503);
        }
        if (! $response->successful()) {
            return response()->json(['success' => false, 'message' => 'Tutor is temporarily unavailable.'], 503);
        }
        $reply = $response->json('candidates.0.content.parts.0.text');
        if (! is_string($reply) || $reply === '') {
            return response()->json(['success' => false, 'message' => 'Tutor did not return a text reply.'], 503);
        }

        return response()->json(['success' => true, 'data' => ['reply' => $reply]]);
    }
}
