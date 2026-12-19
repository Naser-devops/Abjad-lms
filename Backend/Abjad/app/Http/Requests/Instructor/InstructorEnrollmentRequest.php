<?php

namespace App\Http\Requests\Instructor;

use Illuminate\Foundation\Http\FormRequest;

class InstructorEnrollmentRequest extends FormRequest
{
    public function rules(): array
    {
        return ['student_id' => 'required|integer|min:1'];
    }
}
