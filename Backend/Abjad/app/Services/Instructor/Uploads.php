<?php

namespace App\Services\Instructor;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class Uploads
{
    // Only remove files managed by this endpoint, after a successful commit.
    public function save(array $data, array $fields, callable $persist, string $disk = 'public')
    {
        $folder = 'instructor/'.request()->user()->id.'/';
        $new = [];
        $old = [];
        try {
            foreach ($fields as $field => $previous) {
                if (! isset($data[$field])) {
                    continue;
                }
                $multiple = is_array($data[$field]);
                $paths = [];
                foreach ($multiple ? $data[$field] : [$data[$field]] as $file) {
                    $path = $file->store($folder.$field, $disk);
                    abort_unless($path, 500);
                    $new[] = $path;
                    $paths[] = $path;
                }
                $data[$field] = $multiple ? $paths : $paths[0];
                foreach ((array) $previous as $path) {
                    if (is_string($path) && $path === $folder.$field.'/'.basename($path)) {
                        $old[] = $path;
                    }
                }
            }
            $result = DB::transaction(fn () => $persist($data));
        } catch (\Throwable $error) {
            Storage::disk($disk)->delete($new);
            throw $error;
        }
        if ($old !== []) {
            DB::afterCommit(fn () => Storage::disk($disk)->delete($old));
        }

        return $result;
    }
}
