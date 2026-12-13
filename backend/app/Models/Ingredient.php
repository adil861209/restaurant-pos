<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBranch;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Ingredient extends Model
{
    use HasFactory, BelongsToBranch;

    protected $fillable = [
        'branch_id',
        'name',
        'unit_id',
        'stock_qty',
        'alert_threshold',
        'cost_per_unit',
    ];

    protected function casts(): array
    {
        return [
            'stock_qty' => 'decimal:3',
            'alert_threshold' => 'decimal:3',
            'cost_per_unit' => 'decimal:4',
        ];
    }

    public function unit(): \Illuminate\Database\Eloquent\Relations\BelongsTo
    {
        return $this->belongsTo(Unit::class);
    }

    public function recipes(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(ProductRecipe::class);
    }
}
