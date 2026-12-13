<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Traits\ApiResponse;
use App\Models\Expense;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ExpenseController extends Controller
{
    use ApiResponse;

    public function index(Request $request): JsonResponse
    {
        $branchId = $this->resolveBranchFilter($request);
        $category = $request->query('category');
        $search = $request->query('search');

        $baseQuery = Expense::query()->forBranch($branchId);

        $summary = [
            'total' => round((float) (clone $baseQuery)->sum('amount'), 2),
            'restaurant_expense' => round((float) (clone $baseQuery)->where('category', 'restaurant_expense')->sum('amount'), 2),
            'product_cost' => round((float) (clone $baseQuery)->where('category', 'product_cost')->sum('amount'), 2),
            'supplier_payout' => round((float) (clone $baseQuery)->where('category', 'supplier_payout')->sum('amount'), 2),
            'salary' => round((float) (clone $baseQuery)->where('category', 'salary')->sum('amount'), 2),
        ];

        $listQuery = (clone $baseQuery)->with('branch:id,name');
        if ($category && $category !== 'all') {
            $listQuery->where('category', $category);
        }
        if ($search) {
            $listQuery->where(function ($q) use ($search) {
                $q->where('description', 'like', "%{$search}%")
                    ->orWhere('payee', 'like', "%{$search}%");
            });
        }

        $expenses = $listQuery->orderByDesc('expense_date')->orderByDesc('id')->get();

        return $this->success([
            'summary' => $summary,
            'expenses' => $expenses,
        ], 'Expenses retrieved successfully.');
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'branch_id' => ['nullable', 'integer', 'exists:branches,id'],
            'category' => ['required', 'in:restaurant_expense,product_cost,supplier_payout,salary'],
            'description' => ['required', 'string', 'max:255'],
            'payee' => ['required', 'string', 'max:150'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'payment_method' => ['required', 'in:cash,digital,bank'],
            'expense_date' => ['nullable', 'date'],
        ]);

        $branchId = $this->resolveTargetBranchId($request, $validated['branch_id'] ?? null);

        $expense = Expense::create([
            'branch_id' => $branchId,
            'category' => $validated['category'],
            'description' => $validated['description'],
            'payee' => $validated['payee'],
            'amount' => round((float) $validated['amount'], 2),
            'payment_method' => $validated['payment_method'],
            'expense_date' => $validated['expense_date'] ?? now()->toDateString(),
        ]);

        return $this->success($expense->load('branch:id,name'), 'Expense logged successfully.', 201);
    }

    public function destroy(Expense $expense): JsonResponse
    {
        $expense->delete();

        return $this->success(null, 'Expense deleted successfully.');
    }
}
