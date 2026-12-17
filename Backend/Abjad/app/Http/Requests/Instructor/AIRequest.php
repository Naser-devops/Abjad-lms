<?php

namespace App\Http\Requests\Instructor;

use Illuminate\Foundation\Http\FormRequest;

class AIRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'course_id' => 'required|integer',
            'lesson_id' => 'sometimes|integer',
            'student_id' => 'required_if:task,feedback,student-insights|integer',
            'task' => 'required|in:quiz,exercise,feedback,student-insights,course-insights',
            'content' => 'required_if:task,quiz,exercise|string|min:10|max:20000|not_regex:~^https?://\S+$~i',
            'count' => 'integer|between:1,20',
        ];
    }
}
