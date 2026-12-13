<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBranch;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Supplier extends Model
{
    use HasFactory, BelongsToBranch;

    protected $fillable = [
        'branch_id',
        'name',
        'phone',
        'total_billed',
        'balance_due',
    ];

    protected function casts(): array
    {
        return [
            'total_billed' => 'decimal:2',
            'balance_due' => 'decimal:2',
        ];
    }

    public function purchases(): HasMany
    {
        return $this->hasMany(StockPurchase::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(SupplierPayment::class);
    }
}
