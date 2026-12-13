<?php

namespace App\Models\Concerns;

use App\Models\Branch;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

trait BelongsToBranch
{
    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

    /**
     * Scope query to a specific branch unless 'all' or null is provided.
     */
    public function scopeForBranch(Builder $query, int|string|null $branchId): Builder
    {
        if ($branchId === null || $branchId === '' || $branchId === 'all') {
            return $query;
        }

        return $query->where($this->getTable() . '.branch_id', (int) $branchId);
    }
}
