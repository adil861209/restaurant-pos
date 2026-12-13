<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Traits\ApiResponse;
use App\Models\Branch;
use App\Models\Ingredient;
use App\Models\ProductRecipe;
use App\Models\ProductVariation;
use App\Models\Unit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class InventoryController extends Controller
{
    use ApiResponse;

    public function index(Request $request): JsonResponse
    {
        $branchId = $this->resolveBranchFilter($request);

        $units = Unit::query()
            ->forBranch($branchId)
            ->orderBy('name')
            ->get();

        $ingredients = Ingredient::query()
            ->forBranch($branchId)
            ->with(['unit:id,name,abbreviation', 'branch:id,name'])
            ->orderBy('name')
            ->get();

        $variations = ProductVariation::query()
            ->forBranch($branchId)
            ->with([
                'product:id,name,sku,category_id',
                'recipes.ingredient.unit',
            ])
            ->orderBy('product_id')
            ->get();

        $branches = Branch::query()
            ->when($branchId !== 'all', fn ($q) => $q->where('id', (int) $branchId))
            ->get(['id', 'name', 'auto_inventory_enabled']);

        $autoInventoryEnabled = $branches->count() === 1
            ? (bool) $branches->first()->auto_inventory_enabled
            : $branches->every(fn ($b) => (bool) $b->auto_inventory_enabled);

        return $this->success([
            'units' => $units,
            'ingredients' => $ingredients,
            'variations' => $variations,
            'auto_inventory_enabled' => $autoInventoryEnabled,
            'branches' => $branches,
        ], 'Inventory data retrieved successfully.');
    }

    public function toggleAutoInventory(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'branch_id' => ['nullable', 'integer', 'exists:branches,id'],
            'enabled' => ['required', 'boolean'],
        ]);

        $branchFilter = $this->resolveBranchFilter($request);

        if (!empty($validated['branch_id'])) {
            Branch::where('id', $validated['branch_id'])
                ->update(['auto_inventory_enabled' => $validated['enabled']]);
        } elseif ($branchFilter !== 'all') {
            Branch::where('id', (int) $branchFilter)
                ->update(['auto_inventory_enabled' => $validated['enabled']]);
        } else {
            Branch::query()->update(['auto_inventory_enabled' => $validated['enabled']]);
        }

        return $this->success([
            'auto_inventory_enabled' => (bool) $validated['enabled'],
        ], 'Auto inventory setting updated.');
    }

    public function storeIngredient(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'branch_id' => ['nullable', 'integer', 'exists:branches,id'],
            'name' => ['required', 'string', 'max:150'],
            'unit_id' => ['required', 'integer', 'exists:units,id'],
            'stock_qty' => ['required', 'numeric', 'min:0'],
            'alert_threshold' => ['required', 'numeric', 'min:0'],
            'cost_per_unit' => ['required', 'numeric', 'min:0'],
        ]);

        $branchId = $this->resolveTargetBranchId($request, $validated['branch_id'] ?? null);

        $ingredient = Ingredient::create([
            'branch_id' => $branchId,
            'name' => $validated['name'],
            'unit_id' => $validated['unit_id'],
            'stock_qty' => $validated['stock_qty'],
            'alert_threshold' => $validated['alert_threshold'],
            'cost_per_unit' => $validated['cost_per_unit'],
        ]);

        return $this->success(
            $ingredient->load(['unit:id,name,abbreviation', 'branch:id,name']),
            'Ingredient added successfully.',
            201
        );
    }

    public function updateIngredient(Request $request, Ingredient $ingredient): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:150'],
            'unit_id' => ['sometimes', 'required', 'integer', 'exists:units,id'],
            'stock_qty' => ['sometimes', 'required', 'numeric', 'min:0'],
            'alert_threshold' => ['sometimes', 'required', 'numeric', 'min:0'],
            'cost_per_unit' => ['sometimes', 'required', 'numeric', 'min:0'],
        ]);

        $ingredient->update($validated);

        return $this->success(
            $ingredient->fresh(['unit:id,name,abbreviation', 'branch:id,name']),
            'Ingredient updated successfully.'
        );
    }

    public function destroyIngredient(Ingredient $ingredient): JsonResponse
    {
        $ingredient->delete();

        return $this->success(null, 'Ingredient deleted successfully.');
    }

    public function saveRecipe(Request $request, ProductVariation $variation): JsonResponse
    {
        $validated = $request->validate([
            'items' => ['required', 'array'],
            'items.*.ingredient_id' => ['required', 'integer', 'exists:ingredients,id'],
            'items.*.quantity_required' => ['required', 'numeric', 'min:0.0001'],
        ]);

        $totalCost = DB::transaction(function () use ($variation, $validated) {
            ProductRecipe::where('product_variation_id', $variation->id)->delete();

            $costSum = 0.0;
            foreach ($validated['items'] as $item) {
                $ingredient = Ingredient::find($item['ingredient_id']);
                if (!$ingredient) {
                    continue;
                }

                ProductRecipe::create([
                    'branch_id' => $variation->branch_id,
                    'product_variation_id' => $variation->id,
                    'ingredient_id' => $ingredient->id,
                    'quantity_required' => $item['quantity_required'],
                ]);

                $costSum += (float) $ingredient->cost_per_unit * (float) $item['quantity_required'];
            }

            $variation->update(['cost_price' => round($costSum, 2)]);

            return round($costSum, 2);
        });

        return $this->success([
            'variation' => $variation->fresh(['product:id,name,sku', 'recipes.ingredient.unit']),
            'calculated_cost' => $totalCost,
        ], 'Recipe saved and variation cost updated.');
    }
}
