<?php

namespace App\Http\Requests\Instructor;

use Illuminate\Foundation\Http\FormRequest;

class LessonRequest extends FormRequest
{
    public function rules(): array
    {
        $prefix = $this->route('lesson') ? 'sometimes|required' : 'required';

        return [
            'title' => $prefix.'|string|max:255',
            'description' => 'nullable|string',
            'transcript' => 'nullable|string|max:20000',
            'captions_language' => 'nullable|string|regex:/^[a-z]{2,3}(-[a-zA-Z0-9]{2,8})*$/|max:35',
            'resource_url' => 'nullable|url:https|required_with:resource_label|max:500',
            'resource_label' => 'nullable|string|required_with:resource_url|max:255',
            'duration_seconds' => $prefix.'|integer|min:0|max:4294967295',
            'sort_order' => 'sometimes|integer|min:1',
            'video_url' => [
                'bail', ...explode('|', $prefix), 'string', 'url:https,http', 'max:500',
                function ($attribute, $url, $fail) {
                    if (! $this->videoId($url)) {
                        $fail('A valid YouTube video URL is required.');
                    }
                },
            ],
        ];
    }

    private function videoId(string $url): ?string
    {
        // Match exact hosts before extracting the 11-character video ID.
        $host = strtolower(parse_url($url, PHP_URL_HOST));
        $path = parse_url($url, PHP_URL_PATH) ?? '';
        if (parse_url($url, PHP_URL_USER) !== null || parse_url($url, PHP_URL_PORT) !== null) {
            return null;
        }
        if (in_array($host, ['youtu.be', 'www.youtu.be'], true)) {
            $id = substr($path, 1);
        } elseif (in_array($host, ['youtube.com', 'www.youtube.com', 'm.youtube.com'], true)) {
            parse_str(parse_url($url, PHP_URL_QUERY) ?? '', $params);
            if ($path === '/watch') {
                $id = $params['v'] ?? null;
            } elseif (preg_match('~^/(embed|shorts)/([^/]+)$~D', $path, $matches)) {
                $id = $matches[2];
            }
        }

        return is_string($id ?? null) && preg_match('/^[A-Za-z0-9_-]{11}$/D', $id) ? $id : null;
    }

    public function lessonData(): array
    {
        $data = $this->validated();
        if (isset($data['video_url'])) {
            $data['video_url'] = 'https://www.youtube.com/watch?v='.$this->videoId($data['video_url']);
        }

        return $data;
    }
}
