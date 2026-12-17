<?php

namespace App\Http\Requests\Instructor;

use Illuminate\Foundation\Http\FormRequest;

class CourseRequest extends FormRequest
{
    public function rules(): array
    {
        $prefix = $this->route('course') ? 'sometimes|required' : 'required';

        return [
            'title' => $prefix.'|string|max:255',
            'description' => $prefix.'|string',
            'thumbnail' => $prefix.'|image|mimes:jpeg,jpg,png,webp|extensions:jpg,jpeg,png,webp|max:4096',
            'preview_video' => 'nullable|url:http,https|max:500',
            'category_id' => $prefix.'|integer|exists:categories,id,status,active',
            'level_id' => $prefix.'|integer|exists:levels,id',
            'instructor_id' => 'missing',
            'status' => 'missing',
            'published_at' => 'missing',
        ];
    }
}
