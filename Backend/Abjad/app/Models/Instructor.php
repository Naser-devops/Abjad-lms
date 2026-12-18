<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class Instructor extends Authenticatable
{
    use Notifiable, SoftDeletes;

    protected $fillable = [
        'name',
        'image',
        'phone',
        'nationality',
        'bio',
    ];

    protected $hidden = [
        'password',
        'google_id',
    ];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
        ];
    }

    public function scopePubliclyListed(Builder $query): Builder
    {
        return $query->where('status', 'active')
            ->whereHas('application', fn (Builder $application) => $application->where('approval_status', 'approved'));
    }

    public function application(): HasOne
    {
        return $this->hasOne(InstructorApplication::class);
    }

    public function courses(): HasMany
    {
        return $this->hasMany(Course::class);
    }

    public function instructorEarnings(): HasMany
    {
        return $this->hasMany(InstructorEarning::class);
    }

    public function withdrawals(): HasMany
    {
        return $this->hasMany(Withdrawal::class);
    }

    public function reviews(): HasManyThrough
    {
        return $this->hasManyThrough(Review::class, Course::class);
    }
}
