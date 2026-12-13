<?php

namespace Database\Seeders;

use App\Models\Branch;
use App\Models\Category;
use App\Models\Deal;
use App\Models\Ingredient;
use App\Models\Product;
use App\Models\ProductRecipe;
use App\Models\Unit;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DevASeeder extends Seeder
{
    /**
     * Seed realistic multi-branch catalog, inventory, recipes, and deals for Dev A modules.
     */
    public function run(): void
    {
        $branches = Branch::all();

        foreach ($branches as $branch) {
            // Units
            $unitMap = [];
            foreach ([
                ['name' => 'Kilogram', 'abbreviation' => 'kg'],
                ['name' => 'Gram', 'abbreviation' => 'g'],
                ['name' => 'Liter', 'abbreviation' => 'L'],
                ['name' => 'Milliliter', 'abbreviation' => 'ml'],
                ['name' => 'Pieces', 'abbreviation' => 'pcs'],
            ] as $u) {
                $unit = Unit::updateOrCreate(
                    ['branch_id' => $branch->id, 'abbreviation' => $u['abbreviation']],
                    ['name' => $u['name']]
                );
                $unitMap[$u['abbreviation']] = $unit;
            }

            // Ingredients
            $beef = Ingredient::updateOrCreate(
                ['branch_id' => $branch->id, 'name' => 'Wagyu Beef Patty'],
                ['unit_id' => $unitMap['pcs']->id, 'stock_qty' => 85, 'alert_threshold' => 20, 'cost_per_unit' => 2.40]
            );
            $bun = Ingredient::updateOrCreate(
                ['branch_id' => $branch->id, 'name' => 'Brioche Bun'],
                ['unit_id' => $unitMap['pcs']->id, 'stock_qty' => 14, 'alert_threshold' => 25, 'cost_per_unit' => 0.55]
            );
            $cheese = Ingredient::updateOrCreate(
                ['branch_id' => $branch->id, 'name' => 'Aged Cheddar Slice'],
                ['unit_id' => $unitMap['pcs']->id, 'stock_qty' => 140, 'alert_threshold' => 30, 'cost_per_unit' => 0.35]
            );
            $potatoes = Ingredient::updateOrCreate(
                ['branch_id' => $branch->id, 'name' => 'Russet Fries'],
                ['unit_id' => $unitMap['g']->id, 'stock_qty' => 12000, 'alert_threshold' => 2500, 'cost_per_unit' => 0.004]
            );
            $syrup = Ingredient::updateOrCreate(
                ['branch_id' => $branch->id, 'name' => 'Craft Cola Syrup'],
                ['unit_id' => $unitMap['ml']->id, 'stock_qty' => 4500, 'alert_threshold' => 1000, 'cost_per_unit' => 0.008]
            );

            // Categories
            $burgersCat = Category::updateOrCreate(
                ['branch_id' => $branch->id, 'slug' => 'burgers'],
                ['name' => 'Burgers', 'sort_order' => 1, 'is_active' => true]
            );
            $sidesCat = Category::updateOrCreate(
                ['branch_id' => $branch->id, 'slug' => 'sides'],
                ['name' => 'Sides', 'sort_order' => 2, 'is_active' => true]
            );
            $drinksCat = Category::updateOrCreate(
                ['branch_id' => $branch->id, 'slug' => 'beverages'],
                ['name' => 'Beverages', 'sort_order' => 3, 'is_active' => true]
            );

            // Products + Variations + Add-ons
            $smashBurger = Product::updateOrCreate(
                ['branch_id' => $branch->id, 'sku' => 'BRG-' . $branch->id . '01'],
                ['category_id' => $burgersCat->id, 'name' => 'Truffle Smash Burger', 'is_active' => true]
            );
            $burgerSingle = $smashBurger->variations()->updateOrCreate(
                ['branch_id' => $branch->id, 'name' => 'Single'],
                ['cost_price' => 3.30, 'selling_price' => 11.50]
            );
            $burgerDouble = $smashBurger->variations()->updateOrCreate(
                ['branch_id' => $branch->id, 'name' => 'Double'],
                ['cost_price' => 6.05, 'selling_price' => 15.50]
            );
            $smashBurger->addons()->updateOrCreate(
                ['branch_id' => $branch->id, 'name' => 'Extra Cheddar'],
                ['price' => 1.50, 'is_active' => true]
            );
            $smashBurger->addons()->updateOrCreate(
                ['branch_id' => $branch->id, 'name' => 'Crispy Jalapenos'],
                ['price' => 1.00, 'is_active' => true]
            );

            $fries = Product::updateOrCreate(
                ['branch_id' => $branch->id, 'sku' => 'SID-' . $branch->id . '01'],
                ['category_id' => $sidesCat->id, 'name' => 'Sea Salt Fries', 'is_active' => true]
            );
            $friesReg = $fries->variations()->updateOrCreate(
                ['branch_id' => $branch->id, 'name' => 'Regular'],
                ['cost_price' => 0.72, 'selling_price' => 4.50]
            );
            $friesLarge = $fries->variations()->updateOrCreate(
                ['branch_id' => $branch->id, 'name' => 'Large'],
                ['cost_price' => 1.08, 'selling_price' => 6.00]
            );

            $cola = Product::updateOrCreate(
                ['branch_id' => $branch->id, 'sku' => 'DRK-' . $branch->id . '01'],
                ['category_id' => $drinksCat->id, 'name' => 'House Craft Cola', 'is_active' => true]
            );
            $colaMed = $cola->variations()->updateOrCreate(
                ['branch_id' => $branch->id, 'name' => 'Medium'],
                ['cost_price' => 0.48, 'selling_price' => 3.50]
            );

            // Recipes
            ProductRecipe::updateOrCreate(
                ['product_variation_id' => $burgerSingle->id, 'ingredient_id' => $beef->id],
                ['branch_id' => $branch->id, 'quantity_required' => 1]
            );
            ProductRecipe::updateOrCreate(
                ['product_variation_id' => $burgerSingle->id, 'ingredient_id' => $bun->id],
                ['branch_id' => $branch->id, 'quantity_required' => 1]
            );
            ProductRecipe::updateOrCreate(
                ['product_variation_id' => $burgerSingle->id, 'ingredient_id' => $cheese->id],
                ['branch_id' => $branch->id, 'quantity_required' => 1]
            );
            ProductRecipe::updateOrCreate(
                ['product_variation_id' => $burgerDouble->id, 'ingredient_id' => $beef->id],
                ['branch_id' => $branch->id, 'quantity_required' => 2]
            );
            ProductRecipe::updateOrCreate(
                ['product_variation_id' => $burgerDouble->id, 'ingredient_id' => $bun->id],
                ['branch_id' => $branch->id, 'quantity_required' => 1]
            );
            ProductRecipe::updateOrCreate(
                ['product_variation_id' => $friesReg->id, 'ingredient_id' => $potatoes->id],
                ['branch_id' => $branch->id, 'quantity_required' => 180]
            );
            ProductRecipe::updateOrCreate(
                ['product_variation_id' => $friesLarge->id, 'ingredient_id' => $potatoes->id],
                ['branch_id' => $branch->id, 'quantity_required' => 270]
            );
            ProductRecipe::updateOrCreate(
                ['product_variation_id' => $colaMed->id, 'ingredient_id' => $syrup->id],
                ['branch_id' => $branch->id, 'quantity_required' => 60]
            );

            // Sample Deal
            $deal = Deal::updateOrCreate(
                ['branch_id' => $branch->id, 'name' => 'Lunch Smash Combo'],
                [
                    'bundle_type' => 'combo',
                    'discount_type' => 'percentage',
                    'discount_value' => 15,
                    'deal_price' => 16.58,
                    'active_days_json' => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
                    'start_time' => '11:00',
                    'end_time' => '15:00',
                    'is_active' => true,
                ]
            );
            if ($deal->items()->count() === 0) {
                $deal->items()->create([
                    'branch_id' => $branch->id,
                    'product_variation_id' => $burgerSingle->id,
                    'quantity' => 1,
                ]);
                $deal->items()->create([
                    'branch_id' => $branch->id,
                    'product_variation_id' => $friesReg->id,
                    'quantity' => 1,
                ]);
                $deal->items()->create([
                    'branch_id' => $branch->id,
                    'product_variation_id' => $colaMed->id,
                    'quantity' => 1,
                ]);
            }
        }
    }
}
