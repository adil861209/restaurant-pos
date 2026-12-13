<?php

namespace Database\Seeders;

use App\Models\Branch;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    /**
     * Seed default users across all POS roles.
     */
    public function run(): void
    {
        $downtown = Branch::where('name', 'Downtown Flagship')->first();
        $westside = Branch::where('name', 'Westside Bistro')->first();

        $users = [
            [
                'branch_id' => null,
                'name' => 'Alex Rivera',
                'email' => 'admin@plateops.pos',
                'password' => Hash::make('password'),
                'role' => 'super_admin',
            ],
            [
                'branch_id' => $downtown?->id,
                'name' => 'Maya Lin',
                'email' => 'manager.downtown@plateops.pos',
                'password' => Hash::make('password'),
                'role' => 'manager',
            ],
            [
                'branch_id' => $downtown?->id,
                'name' => 'Jordan Carter',
                'email' => 'cashier.downtown@plateops.pos',
                'password' => Hash::make('password'),
                'role' => 'cashier',
            ],
            [
                'branch_id' => $westside?->id,
                'name' => 'Samira Patel',
                'email' => 'kitchen.westside@plateops.pos',
                'password' => Hash::make('password'),
                'role' => 'kitchen',
            ],
        ];

        foreach ($users as $user) {
            User::updateOrCreate(
                ['email' => $user['email']],
                $user
            );
        }
    }
}
