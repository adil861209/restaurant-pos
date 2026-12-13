<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Traits\ApiResponse;
use App\Models\Branch;
use App\Models\Expense;
use App\Models\Ingredient;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    use ApiResponse;

    public function index(Request $request): JsonResponse
    {
        $branchId = $this->resolveBranchFilter($request);

        $ordersQuery = Order::query()->forBranch($branchId)->where('status', 'completed');
        $expensesQuery = Expense::query()->forBranch($branchId);
        $ingredientsQuery = Ingredient::query()->forBranch($branchId);

        $grossSales = round((float) (clone $ordersQuery)->sum('total_amount'), 2);
        $cashSales = round((float) (clone $ordersQuery)->where('payment_method', 'cash')->sum('total_amount'), 2);
        $digitalSales = round((float) (clone $ordersQuery)->whereIn('payment_method', ['digital', 'split'])->sum('total_amount'), 2);
        $cardSales = round((float) (clone $ordersQuery)->where('payment_method', 'card')->sum('total_amount'), 2);
        $orderProfit = round((float) (clone $ordersQuery)->sum('profit_margin'), 2);

        $supplierExpenses = round((float) (clone $expensesQuery)->where('category', 'supplier_payout')->sum('amount'), 2);
        $salaryExpenses = round((float) (clone $expensesQuery)->where('category', 'salary')->sum('amount'), 2);
        $operationalExpenses = round((float) (clone $expensesQuery)->whereIn('category', ['restaurant_expense', 'product_cost'])->sum('amount'), 2);
        $totalExpenses = round($supplierExpenses + $salaryExpenses + $operationalExpenses, 2);

        $netProfit = round($grossSales - $totalExpenses, 2);
        $profitMarginPct = $grossSales > 0 ? round(($netProfit / $grossSales) * 100, 1) : 0.0;

        $lowStockItems = (clone $ingredientsQuery)
            ->whereColumn('stock_qty', '<=', 'alert_threshold')
            ->with('unit:id,abbreviation')
            ->orderBy('stock_qty')
            ->get(['id', 'branch_id', 'name', 'unit_id', 'stock_qty', 'alert_threshold']);

        // 7-day Sales & Expense trend
        $trend = [];
        for ($i = 6; $i >= 0; $i--) {
            $date = now()->subDays($i)->toDateString();
            $daySales = round((float) (clone $ordersQuery)->whereDate('created_at', $date)->sum('total_amount'), 2);
            $dayExpenses = round((float) (clone $expensesQuery)->whereDate('expense_date', $date)->sum('amount'), 2);
            $trend[] = [
                'date' => now()->subDays($i)->format('M d'),
                'sales' => $daySales,
                'expenses' => $dayExpenses,
            ];
        }

        // Branch performance breakdown
        $branches = Branch::query()
            ->when($branchId !== 'all', fn ($q) => $q->where('id', (int) $branchId))
            ->get(['id', 'name']);

        $branchPerformance = $branches->map(function (Branch $branch) {
            $sales = round((float) Order::where('branch_id', $branch->id)->where('status', 'completed')->sum('total_amount'), 2);
            return [
                'id' => $branch->id,
                'name' => $branch->name,
                'sales' => $sales,
            ];
        })->values();

        $recentTransactions = (clone $ordersQuery)
            ->with('branch:id,name')
            ->orderByDesc('id')
            ->limit(8)
            ->get(['id', 'branch_id', 'order_number', 'order_type', 'total_amount', 'payment_method', 'status', 'created_at']);

        return $this->success([
            'kpis' => [
                'gross_sales' => $grossSales,
                'cash_sales' => $cashSales,
                'digital_sales' => $digitalSales,
                'card_sales' => $cardSales,
                'order_profit' => $orderProfit,
                'total_expenses' => $totalExpenses,
                'supplier_expenses' => $supplierExpenses,
                'salary_expenses' => $salaryExpenses,
                'operational_expenses' => $operationalExpenses,
                'net_profit' => $netProfit,
                'profit_margin_pct' => $profitMarginPct,
                'low_stock_count' => $lowStockItems->count(),
                'low_stock_items' => $lowStockItems->take(5)->values(),
            ],
            'sales_trend' => $trend,
            'branch_performance' => $branchPerformance,
            'recent_transactions' => $recentTransactions,
        ], 'Dashboard analytics loaded.');
    }
}
