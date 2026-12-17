<?php

namespace App\Http\Resources\Instructor;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LessonResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        parse_str(parse_url($this->video_url, PHP_URL_QUERY) ?? '', $query);
        $id = $query['v'] ?? null;

        return $this->resource->toArray() + ['video_id' => $id, 'embed_url' => $id ? 'https://www.youtube.com/embed/'.$id : null];
    }
}
