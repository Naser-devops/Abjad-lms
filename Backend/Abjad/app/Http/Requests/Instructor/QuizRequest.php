<?php

namespace App\Http\Requests\Instructor;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class QuizRequest extends FormRequest
{
    public function rules(): array
    {
        $update = $this->route('quiz') !== null;

        return [
            'title' => $update ? 'sometimes|required|string|max:255' : 'required|string|max:255',
            'type' => $update ? 'missing' : 'sometimes|in:course,lesson,exercise',
            'lesson_id' => $update ? 'missing' : [
                'required_if:type,lesson,exercise',
                'prohibited_unless:type,lesson,exercise',
                'integer',
                Rule::exists('lessons', 'id')->where('course_id', $this->route('course')->id),
            ],
            'passing_score' => 'nullable|numeric|between:0,100',
            'time_limit_minutes' => 'nullable|integer|between:1,4294967295',
            'max_attempts' => 'nullable|integer|between:1,4294967295',
            'status' => $update ? 'sometimes|in:draft,published' : 'missing',
        ];
    }
}
