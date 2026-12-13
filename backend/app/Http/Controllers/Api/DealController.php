<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Traits\ApiResponse;
use App\Models\Deal;
use App\Models\ProductVariation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DealController extends Controller
{
    use ApiResponse;

    public function index(Request $request): JsonResponse
    {
        $branchId = $this->resolveBranchFilter($request);

        $deals = Deal::query()
            ->forBranch($branchId)
            ->with(['items.variation.product:id,name,sku', 'branch:id,name'])
            ->orderByDesc('id')
            ->get()
            ->map(function (Deal $deal) {
                $regularTotal = $deal->items->sum(function ($item) {
                    return (float) ($item->variation?->selling_price ?? 0) * (int) $item->quantity;
                });
                $deal->regular_total = round($regularTotal, 2);
                return $deal;
            });

        return $this->success($deals, 'Deals retrieved successfully.');
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'branch_id' => ['nullable', 'integer', 'exists:branches,id'],
            'name' => ['required', 'string', 'max:150'],
            'bundle_type' => ['required', 'in:combo,bogo,happy_hour,seasonal'],
            'discount_type' => ['required', 'in:percentage,fixed'],
            'discount_value' => ['required', 'numeric', 'min:0'],
            'deal_price' => ['nullable', 'numeric', 'min:0'],
            'active_days_json' => ['nullable', 'array'],
            'start_time' => ['nullable', 'string', 'max:16'],
            'end_time' => ['nullable', 'string', 'max:16'],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date'],
            'is_active' => ['nullable', 'boolean'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_variation_id' => ['required', 'integer', 'exists:product_variations,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
        ]);

        $branchId = $this->resolveTargetBranchId($request, $validated['branch_id'] ?? null);

        $deal = DB::transaction(function () use ($validated, $branchId) {
            $regularTotal = 0.0;
            foreach ($validated['items'] as $item) {
                $variation = ProductVariation::find($item['product_variation_id']);
                if ($variation) {
                    $regularTotal += (float) $variation->selling_price * (int) $item['quantity'];
                }
            }

            $dealPrice = $validated['deal_price'] ?? $this->calculateDealPrice(
                $regularTotal,
                $validated['discount_type'],
                (float) $validated['discount_value']
            );

            $deal = Deal::create([
                'branch_id' => $branchId,
                'name' => $validated['name'],
                'bundle_type' => $validated['bundle_type'],
                'discount_type' => $validated['discount_type'],
                'discount_value' => $validated['discount_value'],
                'deal_price' => $dealPrice,
                'active_days_json' => $validated['active_days_json'] ?? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                'start_time' => $validated['start_time'] ?? null,
                'end_time' => $validated['end_time'] ?? null,
                'start_date' => $validated['start_date'] ?? null,
                'end_date' => $validated['end_date'] ?? null,
                'is_active' => $validated['is_active'] ?? true,
            ]);

            foreach ($validated['items'] as $item) {
                $deal->items()->create([
                    'branch_id' => $branchId,
                    'product_variation_id' => $item['product_variation_id'],
                    'quantity' => $item['quantity'],
                ]);
            }

            $deal->load(['items.variation.product:id,name,sku', 'branch:id,name']);
            $deal->regular_total = round($regularTotal, 2);

            return $deal;
        });

        return $this->success($deal, 'Deal created successfully.', 201);
    }

    public function update(Request $request, Deal $deal): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:150'],
            'bundle_type' => ['sometimes', 'required', 'in:combo,bogo,happy_hour,seasonal'],
            'discount_type' => ['sometimes', 'required', 'in:percentage,fixed'],
            'discount_value' => ['sometimes', 'required', 'numeric', 'min:0'],
            'deal_price' => ['nullable', 'numeric', 'min:0'],
            'active_days_json' => ['nullable', 'array'],
            'start_time' => ['nullable', 'string', 'max:16'],
            'end_time' => ['nullable', 'string', 'max:16'],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date'],
            'is_active' => ['nullable', 'boolean'],
            'items' => ['sometimes', 'array', 'min:1'],
            'items.*.product_variation_id' => ['required', 'integer', 'exists:product_variations,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
        ]);

        DB::transaction(function () use ($deal, $validated) {
            $deal->update(collect($validated)->except('items')->toArray());

            if (isset($validated['items'])) {
                $deal->items()->delete();
                $regularTotal = 0.0;
                foreach ($validated['items'] as $item) {
                    $variation = ProductVariation::find($item['product_variation_id']);
                    if ($variation) {
                        $regularTotal += (float) $variation->selling_price * (int) $item['quantity'];
                    }
                    $deal->items()->create([
                        'branch_id' => $deal->branch_id,
                        'product_variation_id' => $item['product_variation_id'],
                        'quantity' => $item['quantity'],
                    ]);
                }

                if (!isset($validated['deal_price'])) {
                    $deal->update([
                        'deal_price' => $this->calculateDealPrice(
                            $regularTotal,
                            $deal->discount_type,
                            (float) $deal->discount_value
                        ),
                    ]);
                }
            }
        });

        $deal->refresh()->load(['items.variation.product:id,name,sku', 'branch:id,name']);
        $deal->regular_total = round($deal->items->sum(
            fn ($item) => (float) ($item->variation?->selling_price ?? 0) * (int) $item->quantity
        ), 2);

        return $this->success($deal, 'Deal updated successfully.');
    }

    public function toggleActive(Deal $deal): JsonResponse
    {
        $deal->update(['is_active' => !$deal->is_active]);

        return $this->success($deal, 'Deal status updated.');
    }

    public function destroy(Deal $deal): JsonResponse
    {
        $deal->delete();

        return $this->success(null, 'Deal deleted successfully.');
    }

    private function calculateDealPrice(float $regularTotal, string $discountType, float $discountValue): float
    {
        if ($discountType === 'percentage') {
            return round(max(0, $regularTotal * (1 - ($discountValue / 100))), 2);
        }

        return round(max(0, $regularTotal - $discountValue), 2);
    }
}
