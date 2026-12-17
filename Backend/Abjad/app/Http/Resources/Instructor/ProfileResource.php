<?php

namespace App\Http\Resources\Instructor;

use App\Http\Middleware\EnsureInstructorApproved;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProfileResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return $this->resource->attributesToArray() + [
            'approval_status' => $this->application?->approval_status ?? 'incomplete',
            'can_access_dashboard' => EnsureInstructorApproved::allows($this->resource),
        ];
    }
}
