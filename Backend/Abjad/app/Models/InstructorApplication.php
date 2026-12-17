<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InstructorApplication extends Model
{
    protected $fillable = [
        'specialization',
        'experience_years',
        'qualification',
        'cv',
        'certificates',
    ];

    protected $hidden = [
        'cv',
        'certificates',
    ];

    protected function casts(): array
    {
        return [
            'certificates' => 'array',
            'experience_years' => 'integer',
            'submitted_at' => 'datetime',
            'reviewed_at' => 'datetime',
        ];
    }

    public function instructor(): BelongsTo
    {
        return $this->belongsTo(Instructor::class);
    }
}
