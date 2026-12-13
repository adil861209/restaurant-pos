<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Traits\ApiResponse;
use App\Models\Product;
use App\Models\ProductAddon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProductController extends Controller
{
    use ApiResponse;

    public function index(Request $request): JsonResponse
    {
        $branchId = $this->resolveBranchFilter($request);
        $categoryId = $request->query('category_id');
        $search = $request->query('search');

        $query = Product::query()
            ->forBranch($branchId)
            ->with(['category', 'variations', 'addons', 'branch:id,name']);

        if ($categoryId && $categoryId !== 'all') {
            $query->where('category_id', (int) $categoryId);
        }

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%");
            });
        }

        $products = $query->orderByDesc('id')->get();

        return $this->success($products, 'Products retrieved successfully.');
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'branch_id' => ['nullable', 'integer', 'exists:branches,id'],
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:150'],
            'sku' => ['required', 'string', 'max:64'],
            'image' => ['nullable', 'string', 'max:500'],
            'is_active' => ['nullable', 'boolean'],
            'variations' => ['required', 'array', 'min:1'],
            'variations.*.name' => ['required', 'string', 'max:64'],
            'variations.*.cost_price' => ['required', 'numeric', 'min:0'],
            'variations.*.selling_price' => ['required', 'numeric', 'min:0'],
            'addons' => ['nullable', 'array'],
            'addons.*.name' => ['required', 'string', 'max:120'],
            'addons.*.price' => ['required', 'numeric', 'min:0'],
            'addons.*.is_active' => ['nullable', 'boolean'],
        ]);

        $branchId = $this->resolveTargetBranchId($request, $validated['branch_id'] ?? null);

        $product = DB::transaction(function () use ($validated, $branchId) {
            $product = Product::create([
                'branch_id' => $branchId,
                'category_id' => $validated['category_id'],
                'name' => $validated['name'],
                'sku' => $validated['sku'],
                'image' => $validated['image'] ?? null,
                'is_active' => $validated['is_active'] ?? true,
            ]);

            foreach ($validated['variations'] as $variation) {
                $product->variations()->create([
                    'branch_id' => $branchId,
                    'name' => $variation['name'],
                    'cost_price' => $variation['cost_price'],
                    'selling_price' => $variation['selling_price'],
                ]);
            }

            foreach ($validated['addons'] ?? [] as $addon) {
                $product->addons()->create([
                    'branch_id' => $branchId,
                    'name' => $addon['name'],
                    'price' => $addon['price'],
                    'is_active' => $addon['is_active'] ?? true,
                ]);
            }

            return $product->load(['category', 'variations', 'addons', 'branch:id,name']);
        });

        return $this->success($product, 'Product created successfully.', 201);
    }

    public function update(Request $request, Product $product): JsonResponse
    {
        $validated = $request->validate([
            'category_id' => ['sometimes', 'required', 'integer', 'exists:categories,id'],
            'name' => ['sometimes', 'required', 'string', 'max:150'],
            'sku' => ['sometimes', 'required', 'string', 'max:64'],
            'image' => ['nullable', 'string', 'max:500'],
            'is_active' => ['nullable', 'boolean'],
            'variations' => ['sometimes', 'array', 'min:1'],
            'variations.*.id' => ['nullable', 'integer'],
            'variations.*.name' => ['required', 'string', 'max:64'],
            'variations.*.cost_price' => ['required', 'numeric', 'min:0'],
            'variations.*.selling_price' => ['required', 'numeric', 'min:0'],
            'addons' => ['sometimes', 'array'],
            'addons.*.id' => ['nullable', 'integer'],
            'addons.*.name' => ['required', 'string', 'max:120'],
            'addons.*.price' => ['required', 'numeric', 'min:0'],
            'addons.*.is_active' => ['nullable', 'boolean'],
        ]);

        DB::transaction(function () use ($product, $validated) {
            $product->update(collect($validated)->only([
                'category_id',
                'name',
                'sku',
                'image',
                'is_active',
            ])->toArray());

            if (isset($validated['variations'])) {
                $keptIds = [];
                foreach ($validated['variations'] as $variationData) {
                    if (!empty($variationData['id'])) {
                        $variation = $product->variations()->find($variationData['id']);
                        if ($variation) {
                            $variation->update([
                                'name' => $variationData['name'],
                                'cost_price' => $variationData['cost_price'],
                                'selling_price' => $variationData['selling_price'],
                            ]);
                            $keptIds[] = $variation->id;
                            continue;
                        }
                    }

                    $created = $product->variations()->create([
                        'branch_id' => $product->branch_id,
                        'name' => $variationData['name'],
                        'cost_price' => $variationData['cost_price'],
                        'selling_price' => $variationData['selling_price'],
                    ]);
                    $keptIds[] = $created->id;
                }
                $product->variations()->whereNotIn('id', $keptIds)->delete();
            }

            if (array_key_exists('addons', $validated)) {
                $keptAddonIds = [];
                foreach ($validated['addons'] ?? [] as $addonData) {
                    if (!empty($addonData['id'])) {
                        $addon = $product->addons()->find($addonData['id']);
                        if ($addon) {
                            $addon->update([
                                'name' => $addonData['name'],
                                'price' => $addonData['price'],
                                'is_active' => $addonData['is_active'] ?? true,
                            ]);
                            $keptAddonIds[] = $addon->id;
                            continue;
                        }
                    }

                    $created = $product->addons()->create([
                        'branch_id' => $product->branch_id,
                        'name' => $addonData['name'],
                        'price' => $addonData['price'],
                        'is_active' => $addonData['is_active'] ?? true,
                    ]);
                    $keptAddonIds[] = $created->id;
                }
                $product->addons()->whereNotIn('id', $keptAddonIds)->delete();
            }
        });

        return $this->success(
            $product->fresh(['category', 'variations', 'addons', 'branch:id,name']),
            'Product updated successfully.'
        );
    }

    public function toggleActive(Product $product): JsonResponse
    {
        $product->update(['is_active' => !$product->is_active]);

        return $this->success($product, 'Product status updated.');
    }

    public function destroy(Product $product): JsonResponse
    {
        $product->delete();

        return $this->success(null, 'Product deleted successfully.');
    }

    public function addons(Request $request): JsonResponse
    {
        $branchId = $this->resolveBranchFilter($request);

        $addons = ProductAddon::query()
            ->forBranch($branchId)
            ->with('product:id,name')
            ->orderBy('name')
            ->get();

        return $this->success($addons, 'Add-ons retrieved successfully.');
    }

    public function storeAddon(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'branch_id' => ['nullable', 'integer', 'exists:branches,id'],
            'product_id' => ['nullable', 'integer', 'exists:products,id'],
            'name' => ['required', 'string', 'max:120'],
            'price' => ['required', 'numeric', 'min:0'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $branchId = $this->resolveTargetBranchId($request, $validated['branch_id'] ?? null);

        $addon = ProductAddon::create([
            'branch_id' => $branchId,
            'product_id' => $validated['product_id'] ?? null,
            'name' => $validated['name'],
            'price' => $validated['price'],
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return $this->success($addon->load('product:id,name'), 'Add-on created successfully.', 201);
    }

    public function destroyAddon(ProductAddon $addon): JsonResponse
    {
        $addon->delete();

        return $this->success(null, 'Add-on deleted successfully.');
    }
}
