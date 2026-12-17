<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InstructorEarning extends Model
{
    // Store period_month as the first day of the month.

    protected $fillable = [];

    protected function casts(): array
    {
        return [
            'period_month' => 'date',
            'watch_percentage' => 'decimal:6',
            'amount' => 'decimal:2',
        ];
    }

    public function instructor(): BelongsTo
    {
        return $this->belongsTo(Instructor::class);
    }
}
