import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Plus, ShieldCheck, UserCheck, UserX, X } from 'lucide-react';
import apiClient from '../../api/client';
import CustomDropdown from '../../components/ui/CustomDropdown';
import { useBranch } from '../../context/BranchContext';
import { useToast } from '../../context/ToastContext';

const ROLE_OPTIONS = [
  { value: 'Head Chef', label: 'Head Chef' },
  { value: 'Store Manager', label: 'Store Manager' },
  { value: 'Cashier / POS', label: 'Cashier / POS' },
  { value: 'Kitchen Staff', label: 'Kitchen Staff' },
  { value: 'Delivery Rider', label: 'Delivery Rider' },
];

const ROLE_PERMISSIONS = [
  {
    role: 'Super Admin',
    scope: 'All Branches',
    access: 'Full access to Dashboard, POS, Catalog, Inventory, Suppliers, Staff, and Settings.',
  },
  {
    role: 'Manager',
    scope: 'Assigned Branch',
    access: 'Manage branch POS, Inventory, Deals, Suppliers, Staff attendance, and local Settings.',
  },
  {
    role: 'Cashier',
    scope: 'Assigned Branch',
    access: 'Operate POS Terminal, process Cash/Digital orders, and apply active Deals.',
  },
  {
    role: 'Kitchen',
    scope: 'Assigned Branch',
    access: 'View incoming POS orders, kitchen tickets, and ingredient stock alerts.',
  },
];

export default function StaffPage() {
  const { branches, selectedBranchId } = useBranch();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState('directory');
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [staff, setStaff] = useState([]);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState(false);

  // Add Staff Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [branchId, setBranchId] = useState('');
  const [empCode, setEmpCode] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('Cashier / POS');
  const [baseSalary, setBaseSalary] = useState('1600');
  const [dailyDeduction, setDailyDeduction] = useState('60');
  const [saving, setSaving] = useState(false);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/staff', { params: { month } });
      const list = res.data?.staff || [];
      setStaff(list);
      if (list.length > 0) {
        setSelectedStaffId((prev) =>
          list.some((s) => String(s.id) === String(prev)) ? prev : String(list[0].id)
        );
      }
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    loadStaff();
  }, [loadStaff, selectedBranchId]);

  const selectedMember = useMemo(
    () => staff.find((s) => String(s.id) === String(selectedStaffId)) || null,
    [staff, selectedStaffId]
  );

  const kpis = useMemo(() => {
    const totalStaff = staff.length;
    const monthlyPayroll = staff.reduce((s, m) => s + m.net_payable, 0);
    const totalDeductions = staff.reduce((s, m) => s + m.absence_deductions, 0);
    const totalPresent = staff.reduce((s, m) => s + m.present_count, 0);
    const totalAbsent = staff.reduce((s, m) => s + m.absent_count, 0);
    return { totalStaff, monthlyPayroll, totalDeductions, totalPresent, totalAbsent };
  }, [staff]);

  const handleMarkAttendance = async (status) => {
    if (!selectedMember) return;
    const today = new Date().toISOString().slice(0, 10);
    await apiClient.post(`/staff/${selectedMember.id}/attendance`, {
      date: today,
      status,
    });
    addToast({
      type: 'info',
      title: 'Attendance Updated',
      message: `${selectedMember.name} marked ${status} for ${today}.`,
    });
    loadStaff();
  };

  const handleApprovePayroll = async () => {
    if (!selectedMember) return;
    setApproving(true);
    try {
      await apiClient.post(`/staff/${selectedMember.id}/approve-payroll`, { month });
      addToast({
        type: 'success',
        title: 'Payroll Approved',
        message: `Net payable $${selectedMember.net_payable.toFixed(2)} logged to expenses.`,
      });
      loadStaff();
    } finally {
      setApproving(false);
    }
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiClient.post('/staff', {
        branch_id: Number(branchId),
        emp_code: empCode.trim(),
        name: name.trim(),
        role,
        base_salary: Number(baseSalary),
        daily_deduction_rate: Number(dailyDeduction),
      });
      addToast({ type: 'success', title: 'Staff Added', message: `${name} added to roster.` });
      setModalOpen(false);
      loadStaff();
    } finally {
      setSaving(false);
    }
  };

  const staffOptions = staff.map((s) => ({
    value: String(s.id),
    label: `${s.name} (${s.role})`,
  }));
  const branchOptions = branches.map((b) => ({ value: String(b.id), label: b.name }));

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">
            Staff &amp; Salaries
          </h1>
          <p className="text-xs text-slate-500">
            Manage employee directory, branch attendance, and monthly salary deductions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setBranchId(
              selectedBranchId !== 'all' ? String(selectedBranchId) : String(branches[0]?.id || '1')
            );
            setEmpCode(`EMP-${Math.floor(100 + Math.random() * 900)}`);
            setName('');
            setModalOpen(true);
          }}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-medium text-white hover:bg-slate-800"
        >
          <Plus className="h-3.5 w-3.5" /> Add Staff Member
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('directory')}
          className={`border-b-2 px-3 py-2 text-xs font-medium ${
            activeTab === 'directory'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Staff Directory ({staff.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('roles')}
          className={`border-b-2 px-3 py-2 text-xs font-medium ${
            activeTab === 'roles'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Roles &amp; Permissions (4)
        </button>
      </div>

      {activeTab === 'roles' ? (
        <div className="grid gap-3 md:grid-cols-2">
          {ROLE_PERMISSIONS.map((rp) => (
            <div key={rp.role} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <ShieldCheck className="h-4 w-4 text-slate-600" />
                  {rp.role}
                </span>
                <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                  {rp.scope}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">{rp.access}</p>
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-[11px] font-medium text-slate-500">Total Staff</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
                {kpis.totalStaff} Employees
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-[11px] font-medium text-slate-500">Monthly Payroll</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
                ${kpis.monthlyPayroll.toFixed(2)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-[11px] font-medium text-slate-500">Deductions (Absences)</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-rose-600">
                ${kpis.totalDeductions.toFixed(2)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-[11px] font-medium text-slate-500">Attendance Logs ({month})</p>
              <p className="mt-1 text-sm font-bold tabular-nums text-slate-900">
                {kpis.totalPresent} Present &bull; {kpis.totalAbsent} Absent
              </p>
            </div>
          </div>

          {/* Split Table + Absence Panel */}
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-8">
              <h2 className="mb-3 text-xs font-semibold text-slate-900 uppercase">
                Staff &amp; Payroll Table
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500 uppercase">
                    <tr>
                      <th className="px-3 py-2">Employee</th>
                      <th className="px-3 py-2">Role</th>
                      <th className="px-3 py-2">Base Salary</th>
                      <th className="px-3 py-2">Attendance</th>
                      <th className="px-3 py-2">Deductions</th>
                      <th className="px-3 py-2">Net Payable</th>
                      <th className="px-3 py-2">Payroll</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loading ? (
                      <tr>
                        <td colSpan={7} className="px-3 py-8 text-center text-slate-400">
                          Loading staff...
                        </td>
                      </tr>
                    ) : (
                      staff.map((m) => {
                        const isSelected = String(m.id) === String(selectedStaffId);
                        return (
                          <tr
                            key={m.id}
                            onClick={() => setSelectedStaffId(String(m.id))}
                            className={`cursor-pointer transition-colors ${
                              isSelected ? 'bg-slate-50' : 'hover:bg-slate-50/60'
                            }`}
                          >
                            <td className="px-3 py-2.5">
                              <p className="font-semibold text-slate-900">{m.name}</p>
                              <p className="font-mono text-[10px] text-slate-400">
                                {m.emp_code}
                                {m.branch?.name ? ` • ${m.branch.name}` : ''}
                              </p>
                            </td>
                            <td className="px-3 py-2.5 text-slate-600">{m.role}</td>
                            <td className="px-3 py-2.5 tabular-nums text-slate-700">
                              ${m.base_salary.toFixed(2)}
                            </td>
                            <td className="px-3 py-2.5 tabular-nums">
                              <span className="text-slate-700">{m.present_count} Present</span>
                              <span className="block text-[10px] text-slate-400">
                                {m.absent_count} Absent
                              </span>
                            </td>
                            <td className="px-3 py-2.5 font-medium tabular-nums text-rose-600">
                              {m.absence_deductions > 0
                                ? `-$${m.absence_deductions.toFixed(2)}`
                                : '$0.00'}
                            </td>
                            <td className="px-3 py-2.5 font-bold tabular-nums text-slate-900">
                              ${m.net_payable.toFixed(2)}
                            </td>
                            <td className="px-3 py-2.5">
                              {m.is_paid ? (
                                <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                  Paid
                                </span>
                              ) : (
                                <span className="inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                  Pending
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right Panel: Absences & Deductions */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 lg:col-span-4">
              <div>
                <h2 className="text-xs font-semibold text-slate-900">
                  Absences &amp; Deductions (Branch-wise)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Deduction rules, attendance marking &amp; payroll approval
                </p>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Selected Employee
                </label>
                <CustomDropdown
                  options={staffOptions}
                  value={selectedStaffId}
                  onChange={setSelectedStaffId}
                  className="w-full"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">Month</label>
                <input
                  type="month"
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs tabular-nums"
                />
              </div>

              {selectedMember && (
                <>
                  <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                    <p className="font-semibold text-slate-800">Attendance Summary</p>
                    <p className="text-slate-600 tabular-nums">
                      {selectedMember.present_count} present &bull; {selectedMember.absent_count}{' '}
                      absent
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      Rule: ${selectedMember.daily_deduction_rate.toFixed(2)}/day for absence
                    </p>
                    <div className="flex items-center justify-between border-t border-slate-200 pt-2 font-semibold">
                      <span className="text-slate-700">Total Deduction</span>
                      <span className="tabular-nums text-rose-600">
                        -${selectedMember.absence_deductions.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between font-bold">
                      <span className="text-slate-900">Net Payable</span>
                      <span className="tabular-nums text-slate-900">
                        ${selectedMember.net_payable.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleMarkAttendance('present')}
                      className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <UserCheck className="h-3.5 w-3.5 text-emerald-600" /> Mark Present
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMarkAttendance('absent')}
                      className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-rose-50"
                    >
                      <UserX className="h-3.5 w-3.5 text-rose-600" /> Mark Absent
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={approving || selectedMember.is_paid}
                    onClick={handleApprovePayroll}
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {selectedMember.is_paid
                      ? 'Payroll Paid'
                      : approving
                      ? 'Approving...'
                      : 'Approve Payroll'}
                  </button>
                </>
              )}
            </div>
          </div>
        </>
      )}

      {/* Add Staff Modal */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setModalOpen(false)}
              className="fixed inset-0 bg-slate-900/25 backdrop-blur-[1px]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 6 }}
              className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">Add Staff Member</h2>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleCreateStaff} className="space-y-3">
                {selectedBranchId === 'all' && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Branch</label>
                    <CustomDropdown
                      options={branchOptions}
                      value={branchId}
                      onChange={setBranchId}
                      className="w-full"
                    />
                  </div>
                )}

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Code</label>
                    <input
                      type="text"
                      required
                      value={empCode}
                      onChange={(e) => setEmpCode(e.target.value)}
                      className="h-8 w-full rounded-lg border border-slate-200 px-2.5 font-mono text-xs"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Sophia Lin"
                      className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Role</label>
                  <CustomDropdown
                    options={ROLE_OPTIONS}
                    value={role}
                    onChange={setRole}
                    className="w-full"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Base Salary ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={baseSalary}
                      onChange={(e) => setBaseSalary(e.target.value)}
                      className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Daily Absence Deduction ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={dailyDeduction}
                      onChange={(e) => setDailyDeduction(e.target.value)}
                      className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs tabular-nums"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="h-8 rounded-lg bg-slate-900 px-4 text-xs font-medium text-white disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save Staff'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
