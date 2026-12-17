<?php

namespace App\Http\Requests\Instructor;

use Illuminate\Foundation\Http\FormRequest;

class QuestionRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'question_text' => 'sometimes|required|string',
            'question_type' => 'sometimes|required|string',
            'options' => 'nullable|array',
            'correct_answer' => 'sometimes|required|array:value',
            'points' => 'sometimes|integer|between:1,10000',
            'explanation' => 'nullable|string',
            'sort_order' => 'sometimes|integer|between:1,1000000',
            'image_url' => 'sometimes|image|mimes:jpg,jpeg,png,webp|extensions:jpg,jpeg,png,webp|max:4096',
            'audio_url' => 'sometimes|file|mimes:mp3,wav,ogg|extensions:mp3,wav,ogg|max:10240',
        ];
    }
}
