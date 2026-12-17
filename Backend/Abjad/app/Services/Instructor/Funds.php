<?php

namespace App\Services\Instructor;

use App\Models\Instructor;

class Funds
{
    public static function cents(string $amount): int
    {
        // SQLite may return decimal aggregates as floating point values.
        [$units, $fraction] = array_pad(explode('.', $amount, 2), 2, '');

        $digits = str_pad($fraction, 3, '0');

        return (int) $units * 100 + (int) substr($digits, 0, 2) + ($digits[2] >= '5' ? 1 : 0);
    }

    public function summary(Instructor $owner, string $currency): array
    {
        $earnings = $owner->instructorEarnings()->where('currency', $currency);
        $requests = $owner->withdrawals()->where('currency', $currency);
        $totals = $earnings->selectRaw("SUM(amount) AS total, SUM(watch_seconds) AS seconds,
            SUM(CASE WHEN status = 'available' THEN amount ELSE 0 END) AS available,
            SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END) AS settled,
            SUM(CASE WHEN period_month >= ? AND period_month < ? THEN amount ELSE 0 END) AS current_month",
            [now()->startOfMonth()->toDateString(), now()->startOfMonth()->addMonth()->toDateString()])->first();
        $withdrawals = $requests->selectRaw("SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END) AS pending,
            SUM(CASE WHEN status = 'approved' THEN amount ELSE 0 END) AS approved,
            SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END) AS paid")->first();
        $available = self::cents((string) $totals->available);
        $pending = self::cents((string) $withdrawals->pending);
        $approved = self::cents((string) $withdrawals->approved);
        $reserved = $pending + $approved;
        $paid = self::cents((string) $withdrawals->paid);
        // Paid earnings already account for settled withdrawals.
        $settled = self::cents((string) $totals->settled);
        $balance = max(0, $available - $reserved - max(0, $paid - $settled));

        return [
            'currency' => $currency,
            'total_earnings' => self::cents((string) $totals->total) / 100,
            'monthly_earnings' => self::cents((string) $totals->current_month) / 100,
            'available_balance' => sprintf('%d.%02d', intdiv($balance, 100), $balance % 100),
            'pending_withdrawals' => $pending / 100,
            'approved_withdrawals' => $approved / 100,
            'reserved' => $reserved / 100,
            'total_withdrawn' => $paid / 100,
            'watch_seconds' => (int) $totals->seconds,
        ];
    }
}
