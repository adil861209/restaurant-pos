<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Traits\ApiResponse;
use App\Models\Category;
use App\Models\Deal;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\Setting;
use App\Services\InventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class OrderController extends Controller
{
    use ApiResponse;

    public function __construct(private readonly InventoryService $inventoryService)
    {
    }

    public function posBootstrap(Request $request): JsonResponse
    {
        $branchId = $this->resolveBranchFilter($request);
        $targetBranchId = $branchId === 'all'
            ? $this->resolveTargetBranchId($request)
            : (int) $branchId;

        $categories = Category::query()
            ->forBranch($branchId)
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        $products = Product::query()
            ->forBranch($branchId)
            ->where('is_active', true)
            ->with(['category:id,name', 'variations', 'addons' => fn ($q) => $q->where('is_active', true)])
            ->orderBy('name')
            ->get();

        $deals = Deal::query()
            ->forBranch($branchId)
            ->where('is_active', true)
            ->with(['items.variation.product:id,name'])
            ->orderBy('name')
            ->get()
            ->map(function (Deal $deal) {
                $regularTotal = $deal->items->sum(
                    fn ($item) => (float) ($item->variation?->selling_price ?? 0) * (int) $item->quantity
                );
                $deal->regular_total = round($regularTotal, 2);
                $deal->cost_total = round($deal->items->sum(
                    fn ($item) => (float) ($item->variation?->cost_price ?? 0) * (int) $item->quantity
                ), 2);
                return $deal;
            });

        $setting = Setting::where('branch_id', $targetBranchId)->first();

        return $this->success([
            'categories' => $categories,
            'products' => $products,
            'deals' => $deals,
            'setting' => $setting,
        ], 'POS catalog loaded.');
    }

    public function index(Request $request): JsonResponse
    {
        $branchId = $this->resolveBranchFilter($request);

        $orders = Order::query()
            ->forBranch($branchId)
            ->with('items')
            ->orderByDesc('id')
            ->limit(50)
            ->get();

        return $this->success($orders, 'Orders retrieved successfully.');
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'branch_id' => ['nullable', 'integer', 'exists:branches,id'],
            'order_type' => ['required', 'in:dine_in,takeaway,delivery'],
            'table_number' => ['nullable', 'string', 'max:32'],
            'payment_method' => ['required', 'in:cash,card,digital,split'],
            'received_cash' => ['nullable', 'numeric', 'min:0'],
            'discount_amount' => ['nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.type' => ['required', 'in:product,deal'],
            'items.*.product_variation_id' => ['nullable', 'integer', 'exists:product_variations,id'],
            'items.*.deal_id' => ['nullable', 'integer', 'exists:deals,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
            'items.*.addons' => ['nullable', 'array'],
            'items.*.addons.*.name' => ['required', 'string'],
            'items.*.addons.*.price' => ['required', 'numeric', 'min:0'],
        ]);

        $branchId = $this->resolveTargetBranchId($request, $validated['branch_id'] ?? null);
        $setting = Setting::where('branch_id', $branchId)->first();
        $taxRate = (float) ($setting?->tax_rate ?? 0);

        $result = DB::transaction(function () use ($validated, $branchId, $taxRate) {
            $subtotal = 0.0;
            $totalCost = 0.0;
            $preparedItems = [];

            foreach ($validated['items'] as $entry) {
                $qty = (int) $entry['quantity'];

                if ($entry['type'] === 'deal' && !empty($entry['deal_id'])) {
                    $deal = Deal::with('items.variation')->findOrFail($entry['deal_id']);
                    $unitPrice = (float) $deal->deal_price;
                    $unitCost = (float) $deal->items->sum(
                        fn ($di) => (float) ($di->variation?->cost_price ?? 0) * (int) $di->quantity
                    );
                    $lineTotal = round($unitPrice * $qty, 2);

                    $subtotal += $lineTotal;
                    $totalCost += round($unitCost * $qty, 2);

                    $preparedItems[] = [
                        'branch_id' => $branchId,
                        'product_variation_id' => null,
                        'deal_id' => $deal->id,
                        'item_name' => $deal->name,
                        'size_name' => 'Deal',
                        'quantity' => $qty,
                        'unit_price' => $unitPrice,
                        'unit_cost' => round($unitCost, 2),
                        'addons_json' => [],
                        'line_total' => $lineTotal,
                    ];
                    continue;
                }

                $variation = ProductVariation::with('product')->findOrFail($entry['product_variation_id']);
                $addons = $entry['addons'] ?? [];
                $addonsTotal = collect($addons)->sum(fn ($a) => (float) ($a['price'] ?? 0));
                $unitPrice = (float) $variation->selling_price + $addonsTotal;
                $unitCost = (float) $variation->cost_price;
                $lineTotal = round($unitPrice * $qty, 2);

                $subtotal += $lineTotal;
                $totalCost += round($unitCost * $qty, 2);

                $preparedItems[] = [
                    'branch_id' => $branchId,
                    'product_variation_id' => $variation->id,
                    'deal_id' => null,
                    'item_name' => $variation->product?->name ?? 'Item',
                    'size_name' => $variation->name,
                    'quantity' => $qty,
                    'unit_price' => round($unitPrice, 2),
                    'unit_cost' => round($unitCost, 2),
                    'addons_json' => $addons,
                    'line_total' => $lineTotal,
                ];
            }

            $discountAmount = round((float) ($validated['discount_amount'] ?? 0), 2);
            $taxableAmount = max(0, $subtotal - $discountAmount);
            $taxAmount = round($taxableAmount * ($taxRate / 100), 2);
            $totalAmount = round($taxableAmount + $taxAmount, 2);
            $profitMargin = round($taxableAmount - $totalCost, 2);

            $order = Order::create([
                'branch_id' => $branchId,
                'order_number' => 'ORD-' . now()->format('ymd') . '-' . strtoupper(Str::random(5)),
                'order_type' => $validated['order_type'],
                'table_number' => $validated['table_number'] ?? null,
                'subtotal' => round($subtotal, 2),
                'tax_amount' => $taxAmount,
                'discount_amount' => $discountAmount,
                'total_amount' => $totalAmount,
                'total_cost' => round($totalCost, 2),
                'profit_margin' => $profitMargin,
                'payment_method' => $validated['payment_method'],
                'received_cash' => round((float) ($validated['received_cash'] ?? $totalAmount), 2),
                'status' => 'completed',
                'notes' => $validated['notes'] ?? null,
            ]);

            foreach ($preparedItems as $itemData) {
                $order->items()->create($itemData);
            }

            $deductions = $this->inventoryService->deductStockForOrder($order);

            return [
                'order' => $order->load('items'),
                'inventory_deductions' => $deductions,
            ];
        });

        return $this->success($result, 'Order completed successfully.', 201);
    }
}
