<?php

namespace App\Http\Requests\Instructor;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ReportRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'date_from' => 'date_format:Y-m-d',
            'date_to' => ['date_format:Y-m-d', Rule::when($this->filled('date_from'), 'after_or_equal:date_from')],
            'course_id' => 'integer',
            'search' => 'string|max:100',
            'page' => 'integer|min:1',
            'per_page' => 'integer|between:1,100',
        ];
    }
}
