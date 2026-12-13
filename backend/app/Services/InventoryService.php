<?php

namespace App\Services;

use App\Models\Deal;
use App\Models\Ingredient;
use App\Models\Order;
use App\Models\ProductRecipe;
use Illuminate\Support\Facades\DB;

class InventoryService
{
    /**
     * Automatically deduct ingredient quantities based on recipes when an order completes,
     * if `auto_inventory_enabled` is ON for the order's branch.
     *
     * @return array<int, array<string, mixed>>
     */
    public function deductStockForOrder(Order $order): array
    {
        $order->loadMissing(['branch', 'items']);

        if (!$order->branch || !$order->branch->auto_inventory_enabled) {
            return [];
        }

        if ($order->status !== 'completed') {
            return [];
        }

        return DB::transaction(function () use ($order) {
            $variationQuantities = [];

            foreach ($order->items as $item) {
                if ($item->product_variation_id) {
                    $vid = (int) $item->product_variation_id;
                    $variationQuantities[$vid] = ($variationQuantities[$vid] ?? 0) + (int) $item->quantity;
                } elseif ($item->deal_id) {
                    $deal = Deal::with('items')->find($item->deal_id);
                    if ($deal) {
                        foreach ($deal->items as $dealItem) {
                            $vid = (int) $dealItem->product_variation_id;
                            $variationQuantities[$vid] = ($variationQuantities[$vid] ?? 0)
                                + ((int) $dealItem->quantity * (int) $item->quantity);
                        }
                    }
                }
            }

            if (empty($variationQuantities)) {
                return [];
            }

            $recipes = ProductRecipe::query()
                ->where('branch_id', $order->branch_id)
                ->whereIn('product_variation_id', array_keys($variationQuantities))
                ->get();

            $ingredientDeductions = [];
            foreach ($recipes as $recipe) {
                $multiplier = $variationQuantities[(int) $recipe->product_variation_id] ?? 0;
                if ($multiplier <= 0) {
                    continue;
                }
                $iid = (int) $recipe->ingredient_id;
                $ingredientDeductions[$iid] = ($ingredientDeductions[$iid] ?? 0.0)
                    + ((float) $recipe->quantity_required * $multiplier);
            }

            $applied = [];
            foreach ($ingredientDeductions as $ingredientId => $deductQty) {
                $ingredient = Ingredient::query()
                    ->where('branch_id', $order->branch_id)
                    ->lockForUpdate()
                    ->find($ingredientId);

                if (!$ingredient) {
                    continue;
                }

                $before = (float) $ingredient->stock_qty;
                $after = max(0.0, $before - $deductQty);
                $ingredient->update(['stock_qty' => $after]);

                $applied[] = [
                    'ingredient_id' => $ingredient->id,
                    'name' => $ingredient->name,
                    'deducted' => round($deductQty, 3),
                    'remaining' => round($after, 3),
                ];
            }

            return $applied;
        });
    }
}
