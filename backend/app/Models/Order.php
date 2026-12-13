<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBranch;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Order extends Model
{
    use HasFactory, BelongsToBranch;

    protected $fillable = [
        'branch_id',
        'order_number',
        'order_type',
        'table_number',
        'subtotal',
        'tax_amount',
        'discount_amount',
        'total_amount',
        'total_cost',
        'profit_margin',
        'payment_method',
        'received_cash',
        'status',
        'notes',
    ];

    public function items(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    protected function casts(): array
    {
        return [
            'subtotal' => 'decimal:2',
            'tax_amount' => 'decimal:2',
            'discount_amount' => 'decimal:2',
            'total_amount' => 'decimal:2',
            'total_cost' => 'decimal:2',
            'profit_margin' => 'decimal:2',
            'received_cash' => 'decimal:2',
        ];
    }
}
