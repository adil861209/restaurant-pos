<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Traits\ApiResponse;
use App\Models\Expense;
use App\Models\SalaryPayout;
use App\Models\StaffAttendance;
use App\Models\StaffMember;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StaffController extends Controller
{
    use ApiResponse;

    public function index(Request $request): JsonResponse
    {
        $branchId = $this->resolveBranchFilter($request);
        $month = $request->query('month', now()->format('Y-m'));

        $staff = StaffMember::query()
            ->forBranch($branchId)
            ->with([
                'branch:id,name',
                'attendance' => fn ($q) => $q->where('date', 'like', "{$month}-%"),
                'payouts' => fn ($q) => $q->where('month', $month),
            ])
            ->orderBy('emp_code')
            ->get()
            ->map(function (StaffMember $member) {
                $presentCount = $member->attendance->where('status', 'present')->count();
                $absentCount = $member->attendance->where('status', 'absent')->count();
                $leaveCount = $member->attendance->where('status', 'leave')->count();
                $deductions = round($absentCount * (float) $member->daily_deduction_rate, 2);
                $netPayable = round(max(0, (float) $member->base_salary - $deductions), 2);
                $payout = $member->payouts->first();

                return [
                    'id' => $member->id,
                    'branch_id' => $member->branch_id,
                    'branch' => $member->branch,
                    'emp_code' => $member->emp_code,
                    'name' => $member->name,
                    'role' => $member->role,
                    'base_salary' => (float) $member->base_salary,
                    'daily_deduction_rate' => (float) $member->daily_deduction_rate,
                    'status' => $member->status,
                    'present_count' => $presentCount,
                    'absent_count' => $absentCount,
                    'leave_count' => $leaveCount,
                    'absence_deductions' => $deductions,
                    'net_payable' => $netPayable,
                    'is_paid' => (bool) ($payout?->is_paid ?? false),
                    'recent_attendance' => $member->attendance->sortByDesc('date')->values(),
                ];
            });

        return $this->success([
            'month' => $month,
            'staff' => $staff,
        ], 'Staff and payroll data loaded.');
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'branch_id' => ['nullable', 'integer', 'exists:branches,id'],
            'emp_code' => ['required', 'string', 'max:32'],
            'name' => ['required', 'string', 'max:150'],
            'role' => ['required', 'string', 'max:64'],
            'base_salary' => ['required', 'numeric', 'min:0'],
            'daily_deduction_rate' => ['required', 'numeric', 'min:0'],
        ]);

        $branchId = $this->resolveTargetBranchId($request, $validated['branch_id'] ?? null);

        $member = StaffMember::create([
            'branch_id' => $branchId,
            'emp_code' => $validated['emp_code'],
            'name' => $validated['name'],
            'role' => $validated['role'],
            'base_salary' => $validated['base_salary'],
            'daily_deduction_rate' => $validated['daily_deduction_rate'],
            'status' => 'active',
        ]);

        return $this->success($member, 'Staff member added successfully.', 201);
    }

    public function recordAttendance(Request $request, StaffMember $staff): JsonResponse
    {
        $validated = $request->validate([
            'date' => ['required', 'date'],
            'status' => ['required', 'in:present,absent,leave'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        $attendance = StaffAttendance::updateOrCreate(
            ['staff_id' => $staff->id, 'date' => $validated['date']],
            [
                'branch_id' => $staff->branch_id,
                'status' => $validated['status'],
                'notes' => $validated['notes'] ?? null,
            ]
        );

        return $this->success($attendance, 'Attendance updated.');
    }

    public function approvePayroll(Request $request, StaffMember $staff): JsonResponse
    {
        $validated = $request->validate([
            'month' => ['required', 'string', 'size:7'],
            'payment_method' => ['nullable', 'in:cash,digital,bank'],
        ]);

        $month = $validated['month'];

        $payout = DB::transaction(function () use ($staff, $month, $validated) {
            $absentCount = StaffAttendance::query()
                ->where('staff_id', $staff->id)
                ->where('date', 'like', "{$month}-%")
                ->where('status', 'absent')
                ->count();

            $deductions = round($absentCount * (float) $staff->daily_deduction_rate, 2);
            $netPayable = round(max(0, (float) $staff->base_salary - $deductions), 2);

            $payout = SalaryPayout::updateOrCreate(
                ['staff_id' => $staff->id, 'month' => $month],
                [
                    'branch_id' => $staff->branch_id,
                    'base_salary' => $staff->base_salary,
                    'absence_deductions' => $deductions,
                    'net_payable' => $netPayable,
                    'is_paid' => true,
                    'paid_at' => now(),
                ]
            );

            // Auto-log salary expense entry
            Expense::create([
                'branch_id' => $staff->branch_id,
                'category' => 'salary',
                'description' => "Salary payout ({$month}) — {$staff->name}",
                'payee' => $staff->name,
                'amount' => $netPayable,
                'payment_method' => $validated['payment_method'] ?? 'bank',
                'expense_date' => now()->toDateString(),
            ]);

            return $payout;
        });

        return $this->success($payout, 'Payroll approved and salary expense logged.', 201);
    }
}
