<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('expenses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('branch_id')->constrained('branches')->cascadeOnDelete();
            $table->enum('category', [
                'restaurant_expense',
                'product_cost',
                'supplier_payout',
                'salary',
            ])->default('restaurant_expense');
            $table->string('description');
            $table->string('payee');
            $table->decimal('amount', 12, 2);
            $table->enum('payment_method', ['cash', 'digital', 'bank'])->default('cash');
            $table->date('expense_date');
            $table->timestamps();

            $table->index(['branch_id', 'category', 'expense_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('expenses');
    }
};
