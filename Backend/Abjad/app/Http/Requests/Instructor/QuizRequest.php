<?php

namespace App\Http\Requests\Instructor;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class QuizRequest extends FormRequest
{
    public function rules(): array
    {
        $update = $this->route('quiz') !== null;
        $type = $update ? $this->route('quiz')->type : $this->input('type', 'course');
        $exam = in_array($type, ['lesson', 'course'], true);

        return [
            'title' => $update ? 'sometimes|required|string|max:255' : 'required|string|max:255',
            'type' => $update ? 'missing' : 'sometimes|in:course,lesson,exercise',
            'lesson_id' => $update ? 'missing' : [
                'required_if:type,lesson,exercise',
                'prohibited_unless:type,lesson,exercise',
                'integer',
                Rule::exists('lessons', 'id')->where('course_id', $this->route('course')->id),
            ],
            'passing_score' => $exam ? 'sometimes|required|numeric|in:80' : 'nullable|numeric|between:0,100',
            'time_limit_minutes' => $exam ? 'prohibited' : 'nullable|integer|between:1,4294967295',
            'max_attempts' => $exam ? 'prohibited' : 'nullable|integer|between:1,4294967295',
            'status' => $update ? 'sometimes|in:draft,published' : 'missing',
        ];
    }
}
