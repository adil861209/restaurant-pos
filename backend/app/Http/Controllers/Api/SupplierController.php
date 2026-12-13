<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Traits\ApiResponse;
use App\Models\Expense;
use App\Models\Ingredient;
use App\Models\StockPurchase;
use App\Models\Supplier;
use App\Models\SupplierPayment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SupplierController extends Controller
{
    use ApiResponse;

    public function index(Request $request): JsonResponse
    {
        $branchId = $this->resolveBranchFilter($request);

        $suppliers = Supplier::query()
            ->forBranch($branchId)
            ->with(['branch:id,name'])
            ->withMax('payments', 'payment_date')
            ->withSum('purchases', 'quantity')
            ->orderByDesc('balance_due')
            ->orderBy('name')
            ->get();

        $ingredients = Ingredient::query()
            ->forBranch($branchId)
            ->with('unit:id,name,abbreviation')
            ->orderBy('name')
            ->get(['id', 'branch_id', 'name', 'unit_id', 'stock_qty', 'cost_per_unit']);

        $purchases = StockPurchase::query()
            ->forBranch($branchId)
            ->with(['supplier:id,name', 'ingredient:id,name'])
            ->orderByDesc('purchase_date')
            ->orderByDesc('id')
            ->limit(25)
            ->get();

        return $this->success([
            'suppliers' => $suppliers,
            'ingredients' => $ingredients,
            'purchases' => $purchases,
        ], 'Suppliers and Khata ledger loaded.');
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'branch_id' => ['nullable', 'integer', 'exists:branches,id'],
            'name' => ['required', 'string', 'max:150'],
            'phone' => ['nullable', 'string', 'max:32'],
        ]);

        $branchId = $this->resolveTargetBranchId($request, $validated['branch_id'] ?? null);

        $supplier = Supplier::create([
            'branch_id' => $branchId,
            'name' => $validated['name'],
            'phone' => $validated['phone'] ?? null,
            'total_billed' => 0,
            'balance_due' => 0,
        ]);

        return $this->success($supplier->load('branch:id,name'), 'Supplier added successfully.', 201);
    }

    public function recordPurchase(Request $request, Supplier $supplier): JsonResponse
    {
        $validated = $request->validate([
            'ingredient_id' => ['required', 'integer', 'exists:ingredients,id'],
            'quantity' => ['required', 'numeric', 'min:0.001'],
            'unit_cost' => ['required', 'numeric', 'min:0'],
            'purchase_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        $purchase = DB::transaction(function () use ($supplier, $validated) {
            $ingredient = Ingredient::lockForUpdate()->findOrFail($validated['ingredient_id']);
            $qty = (float) $validated['quantity'];
            $unitCost = (float) $validated['unit_cost'];
            $totalAmount = round($qty * $unitCost, 2);

            $purchase = StockPurchase::create([
                'branch_id' => $supplier->branch_id,
                'supplier_id' => $supplier->id,
                'ingredient_id' => $ingredient->id,
                'quantity' => $qty,
                'unit_cost' => $unitCost,
                'total_amount' => $totalAmount,
                'purchase_date' => $validated['purchase_date'] ?? now()->toDateString(),
                'notes' => $validated['notes'] ?? null,
            ]);

            $ingredient->update([
                'stock_qty' => round((float) $ingredient->stock_qty + $qty, 3),
                'cost_per_unit' => $unitCost,
            ]);

            $supplier->update([
                'total_billed' => round((float) $supplier->total_billed + $totalAmount, 2),
                'balance_due' => round((float) $supplier->balance_due + $totalAmount, 2),
            ]);

            return $purchase->load(['supplier:id,name', 'ingredient:id,name']);
        });

        return $this->success([
            'purchase' => $purchase,
            'supplier' => $supplier->fresh(),
        ], 'Stock intake recorded and inventory updated.', 201);
    }

    public function recordPayment(Request $request, Supplier $supplier): JsonResponse
    {
        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01'],
            'payment_method' => ['required', 'in:cash,digital,bank'],
            'payment_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        $payment = DB::transaction(function () use ($supplier, $validated) {
            $amount = round((float) $validated['amount'], 2);
            $paymentDate = $validated['payment_date'] ?? now()->toDateString();

            $payment = SupplierPayment::create([
                'branch_id' => $supplier->branch_id,
                'supplier_id' => $supplier->id,
                'amount' => $amount,
                'payment_method' => $validated['payment_method'],
                'payment_date' => $paymentDate,
                'notes' => $validated['notes'] ?? null,
            ]);

            $supplier->update([
                'balance_due' => round(max(0, (float) $supplier->balance_due - $amount), 2),
            ]);

            // Auto-log expense entry for supplier payout
            Expense::create([
                'branch_id' => $supplier->branch_id,
                'category' => 'supplier_payout',
                'description' => $validated['notes'] ?: "Khata payout to {$supplier->name}",
                'payee' => $supplier->name,
                'amount' => $amount,
                'payment_method' => $validated['payment_method'],
                'expense_date' => $paymentDate,
            ]);

            return $payment;
        });

        return $this->success([
            'payment' => $payment,
            'supplier' => $supplier->fresh(),
        ], 'Supplier payment recorded and expense logged.', 201);
    }
}
