<?php

namespace Database\Seeders;

use App\Models\Branch;
use Illuminate\Database\Seeder;

class BranchSeeder extends Seeder
{
    /**
     * Seed core restaurant branches.
     */
    public function run(): void
    {
        $branches = [
            [
                'name' => 'Downtown Flagship',
                'address' => '120 Market Street, Suite 100',
                'phone' => '+1-555-0101',
                'operating_hours' => '09:00 - 23:00',
                'status' => 'active',
            ],
            [
                'name' => 'Westside Bistro',
                'address' => '458 Sunset Boulevard',
                'phone' => '+1-555-0102',
                'operating_hours' => '10:00 - 22:30',
                'status' => 'active',
            ],
            [
                'name' => 'Airport Express',
                'address' => 'Terminal 2, Concourse B',
                'phone' => '+1-555-0103',
                'operating_hours' => '06:00 - 23:30',
                'status' => 'active',
            ],
        ];

        foreach ($branches as $branch) {
            Branch::updateOrCreate(
                ['name' => $branch['name']],
                $branch
            );
        }
    }
}
