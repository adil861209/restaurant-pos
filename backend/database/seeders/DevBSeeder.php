<?php

namespace Database\Seeders;

use App\Models\Branch;
use App\Models\Expense;
use App\Models\Ingredient;
use App\Models\Order;
use App\Models\SalaryPayout;
use App\Models\StaffAttendance;
use App\Models\StaffMember;
use App\Models\StockPurchase;
use App\Models\Supplier;
use App\Models\SupplierPayment;
use Illuminate\Database\Seeder;

class DevBSeeder extends Seeder
{
    /**
     * Seed suppliers, expenses, staff/attendance, and sample completed orders for Dev B analytics.
     */
    public function run(): void
    {
        $branches = Branch::all();
        $month = now()->format('Y-m');

        foreach ($branches as $branch) {
            // Suppliers
            $meatSupplier = Supplier::updateOrCreate(
                ['branch_id' => $branch->id, 'name' => 'Meat Central Ltd.'],
                ['phone' => '+1-555-0192', 'total_billed' => 2400.00, 'balance_due' => 640.00]
            );
            $bakerySupplier = Supplier::updateOrCreate(
                ['branch_id' => $branch->id, 'name' => 'Artisan Bakery Co.'],
                ['phone' => '+1-555-0148', 'total_billed' => 1150.00, 'balance_due' => 0.00]
            );

            $ingredient = Ingredient::where('branch_id', $branch->id)->first();
            if ($ingredient && StockPurchase::where('branch_id', $branch->id)->count() === 0) {
                StockPurchase::create([
                    'branch_id' => $branch->id,
                    'supplier_id' => $meatSupplier->id,
                    'ingredient_id' => $ingredient->id,
                    'quantity' => 100,
                    'unit_cost' => 2.40,
                    'total_amount' => 240.00,
                    'purchase_date' => now()->subDays(3)->toDateString(),
                    'notes' => 'Weekly restock',
                ]);
                SupplierPayment::create([
                    'branch_id' => $branch->id,
                    'supplier_id' => $bakerySupplier->id,
                    'amount' => 450.00,
                    'payment_method' => 'bank',
                    'payment_date' => now()->subDays(2)->toDateString(),
                    'notes' => 'Settled monthly invoice',
                ]);
            }

            // Staff Members
            $staffData = [
                ['emp_code' => 'EMP-001', 'name' => 'Ahmad R.', 'role' => 'Head Chef', 'base_salary' => 2800, 'daily_deduction_rate' => 80],
                ['emp_code' => 'EMP-002', 'name' => 'Sarah K.', 'role' => 'Store Manager', 'base_salary' => 2500, 'daily_deduction_rate' => 75],
                ['emp_code' => 'EMP-003', 'name' => 'David Miller', 'role' => 'Cashier / POS', 'base_salary' => 1600, 'daily_deduction_rate' => 60],
                ['emp_code' => 'EMP-004', 'name' => 'Elena Rostova', 'role' => 'Kitchen Staff', 'base_salary' => 1400, 'daily_deduction_rate' => 50],
            ];

            foreach ($staffData as $idx => $s) {
                $member = StaffMember::updateOrCreate(
                    ['branch_id' => $branch->id, 'emp_code' => $s['emp_code']],
                    [
                        'name' => $s['name'],
                        'role' => $s['role'],
                        'base_salary' => $s['base_salary'],
                        'daily_deduction_rate' => $s['daily_deduction_rate'],
                        'status' => 'active',
                    ]
                );

                // Seed 5 days of attendance
                for ($d = 1; $d <= 5; $d++) {
                    $status = ($idx === 2 && $d <= 2) ? 'absent' : 'present';
                    StaffAttendance::updateOrCreate(
                        ['staff_id' => $member->id, 'date' => now()->subDays($d)->toDateString()],
                        ['branch_id' => $branch->id, 'status' => $status]
                    );
                }

                if ($idx === 0) {
                    SalaryPayout::updateOrCreate(
                        ['staff_id' => $member->id, 'month' => $month],
                        [
                            'branch_id' => $branch->id,
                            'base_salary' => $member->base_salary,
                            'absence_deductions' => 0,
                            'net_payable' => $member->base_salary,
                            'is_paid' => true,
                            'paid_at' => now()->subDays(1),
                        ]
                    );
                }
            }

            // Expenses
            if (Expense::where('branch_id', $branch->id)->count() === 0) {
                Expense::create([
                    'branch_id' => $branch->id,
                    'category' => 'supplier_payout',
                    'description' => 'Part payment to Meat Central Ltd.',
                    'payee' => 'Meat Central Ltd.',
                    'amount' => 600.00,
                    'payment_method' => 'digital',
                    'expense_date' => now()->subDays(2)->toDateString(),
                ]);
                Expense::create([
                    'branch_id' => $branch->id,
                    'category' => 'restaurant_expense',
                    'description' => 'Monthly electricity & gas utility',
                    'payee' => 'City Power Grid',
                    'amount' => 380.00,
                    'payment_method' => 'bank',
                    'expense_date' => now()->subDays(1)->toDateString(),
                ]);
                Expense::create([
                    'branch_id' => $branch->id,
                    'category' => 'salary',
                    'description' => "Salary payout ({$month}) — Ahmad R.",
                    'payee' => 'Ahmad R.',
                    'amount' => 2800.00,
                    'payment_method' => 'bank',
                    'expense_date' => now()->subDays(1)->toDateString(),
                ]);
            }

            // Sample Orders for Dashboard trend
            if (Order::where('branch_id', $branch->id)->count() === 0) {
                for ($d = 0; $d < 5; $d++) {
                    $method = $d % 2 === 0 ? 'cash' : 'digital';
                    $sub = 420 + ($d * 65) + ($branch->id * 40);
                    $tax = round($sub * 0.085, 2);
                    $cost = round($sub * 0.34, 2);
                    $order = Order::create([
                        'branch_id' => $branch->id,
                        'order_number' => 'ORD-' . $branch->id . '00' . ($d + 1),
                        'order_type' => $d % 3 === 0 ? 'dine_in' : 'takeaway',
                        'subtotal' => $sub,
                        'tax_amount' => $tax,
                        'discount_amount' => 0,
                        'total_amount' => round($sub + $tax, 2),
                        'total_cost' => $cost,
                        'profit_margin' => round($sub - $cost, 2),
                        'payment_method' => $method,
                        'received_cash' => round($sub + $tax, 2),
                        'status' => 'completed',
                    ]);
                    $order->created_at = now()->subDays($d);
                    $order->save();
                }
            }
        }
    }
}
