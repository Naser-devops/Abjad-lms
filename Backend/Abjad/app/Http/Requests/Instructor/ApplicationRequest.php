<?php

namespace App\Http\Requests\Instructor;

use Illuminate\Foundation\Http\FormRequest;

class ApplicationRequest extends FormRequest
{
    public function rules(): array
    {
        $required = $this->isMethod('post') ? 'required' : 'sometimes|required';

        return [
            'specialization' => $required.'|string|max:255',
            'experience_years' => $required.'|integer|min:0|max:100',
            'qualification' => $required.'|string|max:255',
            'cv' => $required.'|file|mimes:pdf|extensions:pdf|max:5120',
            'certificates' => $required.'|array|list|min:1|max:8',
            'certificates.*' => 'file|mimes:pdf,jpg,jpeg,png|extensions:pdf,jpg,jpeg,png|max:5120',
            'approval_status' => 'missing',
            'reviewed_at' => 'missing',
            'submitted_at' => 'missing',
            'rejection_reason' => 'missing',
            'instructor_id' => 'missing',
        ];
    }
}
