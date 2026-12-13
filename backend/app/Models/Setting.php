<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBranch;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Setting extends Model
{
    use HasFactory, BelongsToBranch;

    protected $fillable = [
        'branch_id',
        'printer_config_json',
        'tax_name',
        'tax_rate',
        'service_charge',
        'delivery_charge',
        'digital_account_details_json',
        'qr_code_url',
    ];

    protected function casts(): array
    {
        return [
            'printer_config_json' => 'array',
            'digital_account_details_json' => 'array',
            'tax_rate' => 'decimal:2',
            'service_charge' => 'decimal:2',
            'delivery_charge' => 'decimal:2',
        ];
    }
}
