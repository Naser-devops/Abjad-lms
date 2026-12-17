<?php

namespace App\Services\Instructor;

use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

class QuestionData
{
    public static function validate(array $data): array
    {
        $type = $data['question_type'] ?? null;
        $list = in_array($type, ['matching', 'ordering'], true);
        $rules = [
            'question_type' => 'required|in:mcq,true_false,fill_blank,matching,ordering,listening,pronunciation,image',
            'question_text' => 'required|string|max:5000',
            'options' => 'nullable|array|list|max:50',
            'options.*' => 'required|string|max:500|distinct:strict',
            'correct_answer' => 'required|array:value',
            'correct_answer.value' => $list ? 'required|array|min:2|max:50' : 'required|string|max:500',
            'explanation' => 'nullable|string|max:5000',
            'points' => 'sometimes|integer|between:1,10000',
        ];
        if ($list) {
            $rules['correct_answer.value.*'] = 'required|string|max:500|distinct:strict';
        }
        $clean = Validator::make($data, $rules)->validate();
        $options = $clean['options'] ?? [];
        $value = $clean['correct_answer']['value'];
        // Options and answers must agree even when just one field was edited.
        $valid = match ($type) {
            'mcq' => count($options) >= 2 && in_array($value, $options, true),
            'true_false' => in_array($value, ['true', 'false'], true) && (! $options || $options === ['true', 'false'] || $options === ['false', 'true']),
            'ordering' => array_is_list($value) && count($options) === count($value) && ! array_diff($value, $options),
            'matching' => ! array_is_list($value) && count($options) === count($value) && ! array_diff($options, array_keys($value)),
            'listening' => ! empty($data['audio_url']) && (! $options || in_array($value, $options, true)),
            'pronunciation','fill_blank' => ! $options,
            'image' => ! empty($data['image_url']) && (! $options || in_array($value, $options, true)),
            default => false,
        };
        if (! $valid) {
            throw ValidationException::withMessages(['correct_answer.value' => 'Check answer, options and required media for this type.']);
        }

        return $clean;
    }
}
