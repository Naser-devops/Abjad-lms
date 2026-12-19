<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class CheckoutAttempt extends Model
{
    use HasUuids;

    protected $guarded = ['*'];

    protected function casts(): array
    {
        return [
            'amount_cents' => 'integer',
            'expires_at' => 'datetime',
        ];
    }

    public function unresolved(): bool
    {
        return in_array($this->status, ['creating', 'open', 'processing'], true);
    }

    public function amount(): string
    {
        return sprintf('%d.%02d', intdiv($this->amount_cents, 100), $this->amount_cents % 100);
    }
}
