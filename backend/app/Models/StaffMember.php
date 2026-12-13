<?php

namespace App\Models;

use App\Models\Concerns\BelongsToBranch;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StaffMember extends Model
{
    use HasFactory, BelongsToBranch;

    protected $table = 'staff_members';

    protected $fillable = [
        'branch_id',
        'emp_code',
        'name',
        'role',
        'base_salary',
        'daily_deduction_rate',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'base_salary' => 'decimal:2',
            'daily_deduction_rate' => 'decimal:2',
        ];
    }

    public function attendance(): HasMany
    {
        return $this->hasMany(StaffAttendance::class, 'staff_id');
    }

    public function payouts(): HasMany
    {
        return $this->hasMany(SalaryPayout::class, 'staff_id');
    }
}
