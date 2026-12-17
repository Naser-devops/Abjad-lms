<?php

namespace App\Http\Requests\Instructor;

use Illuminate\Foundation\Http\FormRequest;

class ProfileRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'name' => 'sometimes|required|string|max:100',
            'image' => 'sometimes|image|mimes:jpg,jpeg,png,webp|extensions:jpg,jpeg,png,webp|max:3072',
            'phone' => 'nullable|string|max:30',
            'nationality' => 'nullable|string|max:100',
            'bio' => 'nullable|string|max:5000',
        ];
    }
}
