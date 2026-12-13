<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Contract stub migration for `ingredients`.
     * Both Dev A (Inventory/Recipes) and Dev B (Suppliers/Dashboard) build against these exact columns.
     */
    public function up(): void
    {
        Schema::create('ingredients', function (Blueprint $table) {
            $table->id();
            $table->foreignId('branch_id')->constrained('branches')->cascadeOnDelete();
            $table->string('name');
            $table->unsignedBigInteger('unit_id')->index();
            $table->decimal('stock_qty', 12, 3)->default(0.000);
            $table->decimal('alert_threshold', 12, 3)->default(0.000);
            $table->decimal('cost_per_unit', 12, 4)->default(0.0000);
            $table->timestamps();

            $table->index(['branch_id', 'name']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('ingredients');
    }
};
