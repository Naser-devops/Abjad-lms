<?php

namespace App\Services\Instructor;

class Sequence
{
    // Move existing rows above the current range before assigning unique positions.
    public function reorder($relation, array $ids): void
    {
        $existing = $relation->get(['id', 'sort_order']);
        abort_unless(count($ids) === $existing->count() && $existing->pluck('id')->diff($ids)->isEmpty(), 422, 'Supply every ID exactly once.');
        if ($ids === []) {
            return;
        }
        $relation->increment('sort_order', $existing->max('sort_order') + count($ids) + 1);
        foreach (array_values($ids) as $position => $id) {
            (clone $relation)->whereKey($id)->update(['sort_order' => $position + 1]);
        }
    }
}
