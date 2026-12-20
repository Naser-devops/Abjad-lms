<?php

namespace App\Http\Controllers\Api\Instructor;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DraftController extends Controller
{
    private const FIELDS = [
        'course' => ['title', 'description', 'preview_video', 'category_id', 'level_id'],
        'lesson' => ['title', 'description', 'video_url', 'duration_seconds', 'transcript', 'captions_language', 'resource_url', 'resource_label'],
        'question' => ['question_text', 'question_type', 'correct', 'explanation', 'options'],
    ];

    private function draft(Request $request, string $scope)
    {
        return DB::table('instructor_drafts')
            ->where('instructor_id', $request->user()->id)
            ->where('scope', $scope);
    }

    public function show(Request $request, string $scope)
    {
        $draft = $this->draft($request, $scope)->first();
        $active = $draft?->payload && now()->subDays(7)->lessThan($draft->updated_at);

        return ['data' => [
            'version' => $draft?->version ?? 0,
            'values' => $active ? json_decode($draft->payload, true, flags: JSON_THROW_ON_ERROR) : null,
            'updated_at' => $active ? \Illuminate\Support\Carbon::parse($draft->updated_at)->toISOString() : null,
        ]];
    }

    public function update(Request $request, string $scope)
    {
        $fields = self::FIELDS[strtok($scope, ':')];
        $rules = [
            'version' => 'required|integer|min:0|max:4294967294',
            'values' => 'present|nullable|array:'.implode(',', $fields),
        ];
        foreach ($fields as $field) {
            $rules['values.'.$field] = match ($field) {
                'options' => 'sometimes|array|list|max:50',
                'duration_seconds' => 'sometimes|nullable|integer|min:0|max:4294967295',
                default => 'sometimes|nullable|string|max:20000',
            };
        }
        if (in_array('options', $fields, true)) {
            $rules['values.options.*'] = 'nullable|string|max:500';
        }
        $data = $request->validate($rules);
        $now = now();
        DB::table('instructor_drafts')->insertOrIgnore([
            'instructor_id' => $request->user()->id, 'scope' => $scope,
            'created_at' => $now, 'updated_at' => $now,
        ]);
        $changed = $this->draft($request, $scope)->where('version', $data['version'])->update([
            'version' => $data['version'] + 1,
            'payload' => $data['values'] === null ? null : json_encode($data['values'], JSON_THROW_ON_ERROR),
            'updated_at' => $now,
        ]);
        abort_unless($changed === 1, 409, 'A newer draft is available.');

        return ['data' => ['version' => $data['version'] + 1]];
    }
}
