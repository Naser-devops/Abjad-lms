<?php

namespace App\Services\Billing;

use App\Models\CheckoutAttempt;
use App\Models\User;
use Illuminate\Support\Carbon;

class SubscriptionAccess
{
    public static function reserved(User $user): bool
    {
        return CheckoutAttempt::where('reserved_by', $user->id)->exists();
    }

    public static function unavailable(User $user): bool
    {
        return $user->trashed() || $user->status !== 'active'
            || $user->subscriptions()->where('status', 'pending')->exists()
            || self::hasAccessPeriod($user);
    }

    public static function periodEnd(Carbon $start, string $cycle): Carbon
    {
        return $cycle === 'yearly'
            ? $start->copy()->addYearNoOverflow() : $start->copy()->addMonthNoOverflow();
    }

    public static function hasAccessPeriod(User $user): bool
    {
        return $user->subscriptions()->whereIn('status', ['active', 'trialing'])
            ->where('ends_at', '>', now())
            ->where(fn ($q) => $q->where('status', 'active')->orWhereNull('trial_ends_at')
                ->orWhere('trial_ends_at', '>', now()))->exists();
    }
}
