<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('staff_members', function (Blueprint $table) {
            $table->id();
            $table->foreignId('branch_id')->constrained('branches')->cascadeOnDelete();
            $table->string('emp_code', 32);
            $table->string('name');
            $table->string('role', 64);
            $table->decimal('base_salary', 12, 2)->default(0.00);
            $table->decimal('daily_deduction_rate', 10, 2)->default(0.00);
            $table->enum('status', ['active', 'inactive'])->default('active');
            $table->timestamps();

            $table->unique(['branch_id', 'emp_code']);
            $table->index(['branch_id', 'status']);
        });

        Schema::create('staff_attendance', function (Blueprint $table) {
            $table->id();
            $table->foreignId('branch_id')->constrained('branches')->cascadeOnDelete();
            $table->foreignId('staff_id')->constrained('staff_members')->cascadeOnDelete();
            $table->date('date');
            $table->enum('status', ['present', 'absent', 'leave'])->default('present');
            $table->string('notes')->nullable();
            $table->timestamps();

            $table->unique(['staff_id', 'date']);
            $table->index(['branch_id', 'date']);
        });

        Schema::create('salary_payouts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('branch_id')->constrained('branches')->cascadeOnDelete();
            $table->foreignId('staff_id')->constrained('staff_members')->cascadeOnDelete();
            $table->string('month', 7); // YYYY-MM
            $table->decimal('base_salary', 12, 2)->default(0.00);
            $table->decimal('absence_deductions', 12, 2)->default(0.00);
            $table->decimal('net_payable', 12, 2)->default(0.00);
            $table->boolean('is_paid')->default(false);
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();

            $table->unique(['staff_id', 'month']);
            $table->index(['branch_id', 'month']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('salary_payouts');
        Schema::dropIfExists('staff_attendance');
        Schema::dropIfExists('staff_members');
    }
};
