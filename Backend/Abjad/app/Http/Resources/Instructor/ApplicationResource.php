<?php

namespace App\Http\Resources\Instructor;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ApplicationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return $this->resource->toArray() + ['certificate_count' => count($this->certificates), 'has_cv' => filled($this->cv)];
    }
}
