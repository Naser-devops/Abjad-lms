<?php

namespace App\Http\Requests\Instructor;

use Illuminate\Foundation\Http\FormRequest;

class GradeAdjustmentRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'score' => 'required|numeric|between:0,100|decimal:0,2',
            'reason' => 'required|string|max:2000',
        ];
    }
}
