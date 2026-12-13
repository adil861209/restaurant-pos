<?php

namespace Database\Seeders;

use App\Models\Branch;
use App\Models\Setting;
use Illuminate\Database\Seeder;

class SettingSeeder extends Seeder
{
    /**
     * Seed default POS & tax settings for each branch.
     */
    public function run(): void
    {
        $branches = Branch::all();

        foreach ($branches as $branch) {
            Setting::updateOrCreate(
                ['branch_id' => $branch->id],
                [
                    'printer_config_json' => [
                        'receipt_printer_ip' => '192.168.1.100',
                        'kitchen_printer_ip' => '192.168.1.101',
                        'paper_width_mm' => 80,
                        'auto_print_receipt' => true,
                    ],
                    'tax_name' => 'Sales Tax',
                    'tax_rate' => 8.50,
                    'service_charge' => 5.00,
                    'delivery_charge' => 4.50,
                    'digital_account_details_json' => [
                        'provider' => 'PlatePay',
                        'merchant_id' => 'MERCH-' . str_pad((string) $branch->id, 3, '0', STR_PAD_LEFT),
                        'account_title' => 'PlateOps ' . $branch->name,
                    ],
                    'qr_code_url' => null,
                ]
            );
        }
    }
}
