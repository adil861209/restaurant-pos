import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, Search, Trash2, X } from 'lucide-react';
import apiClient from '../../api/client';
import CustomDropdown from '../../components/ui/CustomDropdown';
import { useBranch } from '../../context/BranchContext';
import { useToast } from '../../context/ToastContext';

const CATEGORY_OPTIONS = [
  { value: 'all', label: 'All Categories' },
  { value: 'restaurant_expense', label: 'Restaurant Expense' },
  { value: 'product_cost', label: 'Product Cost (COGS)' },
  { value: 'supplier_payout', label: 'Supplier Payout' },
  { value: 'salary', label: 'Staff Salary' },
];

const PAYMENT_OPTIONS = [
  { value: 'cash', label: 'Cash' },
  { value: 'digital', label: 'Digital' },
  { value: 'bank', label: 'Bank Transfer' },
];

const CATEGORY_LABELS = {
  restaurant_expense: 'Operational',
  product_cost: 'Product Cost',
  supplier_payout: 'Supplier Payout',
  salary: 'Salary',
};

export default function ExpensesPage() {
  const { branches, selectedBranchId } = useBranch();
  const { addToast } = useToast();

  const [summary, setSummary] = useState({
    total: 0,
    restaurant_expense: 0,
    product_cost: 0,
    supplier_payout: 0,
    salary: 0,
  });
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [branchId, setBranchId] = useState('');
  const [category, setCategory] = useState('restaurant_expense');
  const [description, setDescription] = useState('');
  const [payee, setPayee] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  const loadExpenses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/expenses', {
        params: {
          category: categoryFilter,
          search: search.trim() || undefined,
        },
      });
      setSummary(res.data?.summary || {});
      setExpenses(res.data?.expenses || []);
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, search]);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses, selectedBranchId]);

  const openLogModal = () => {
    setBranchId(
      selectedBranchId !== 'all' ? String(selectedBranchId) : String(branches[0]?.id || '1')
    );
    setCategory('restaurant_expense');
    setDescription('');
    setPayee('');
    setAmount('');
    setPaymentMethod('cash');
    setExpenseDate(new Date().toISOString().slice(0, 10));
    setModalOpen(true);
  };

  const handleLogExpense = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiClient.post('/expenses', {
        branch_id: Number(branchId),
        category,
        description: description.trim(),
        payee: payee.trim(),
        amount: Number(amount),
        payment_method: paymentMethod,
        expense_date: expenseDate,
      });
      addToast({ type: 'success', title: 'Expense Logged', message: 'Added to expense ledger.' });
      setModalOpen(false);
      loadExpenses();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    await apiClient.delete(`/expenses/${id}`);
    addToast({ type: 'info', title: 'Deleted', message: 'Expense entry removed.' });
    loadExpenses();
  };

  const branchOptions = branches.map((b) => ({ value: String(b.id), label: b.name }));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">
            Expenses Tracking
          </h1>
          <p className="text-xs text-slate-500">
            Track restaurant operating expenses, supplier payouts, and staff salaries.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/suppliers"
            className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Suppliers &amp; Khata
          </Link>
          <button
            type="button"
            onClick={openLogModal}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-medium text-white hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" /> Log Expense
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Total Expenses</p>
          <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
            ${Number(summary.total || 0).toFixed(2)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Supplier Payouts</p>
          <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
            ${Number(summary.supplier_payout || 0).toFixed(2)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Staff Salaries</p>
          <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
            ${Number(summary.salary || 0).toFixed(2)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Operational &amp; COGS</p>
          <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
            ${(Number(summary.restaurant_expense || 0) + Number(summary.product_cost || 0)).toFixed(2)}
          </p>
        </div>
      </div>

      {/* Expense Ledger */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by description or payee..."
              className="h-8 w-full rounded-lg border border-slate-200 pr-3 pl-8 text-xs focus:border-slate-400 focus:outline-none"
            />
          </div>
          <CustomDropdown
            options={CATEGORY_OPTIONS}
            value={categoryFilter}
            onChange={setCategoryFilter}
            className="w-48"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Category</th>
                <th className="px-3 py-2">Description</th>
                <th className="px-3 py-2">Payee</th>
                <th className="px-3 py-2">Method</th>
                <th className="px-3 py-2">Amount</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-3 py-8 text-center text-slate-400">
                    Loading expenses...
                  </td>
                </tr>
              ) : expenses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-8 text-center text-slate-400">
                    No expenses recorded.
                  </td>
                </tr>
              ) : (
                expenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 tabular-nums text-slate-500">{exp.expense_date}</td>
                    <td className="px-3 py-2.5">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        {CATEGORY_LABELS[exp.category] || exp.category}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-medium text-slate-900">
                      {exp.description}
                      {exp.branch?.name && (
                        <span className="ml-2 text-[10px] text-slate-400">({exp.branch.name})</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">{exp.payee}</td>
                    <td className="px-3 py-2.5 capitalize text-slate-600">
                      {exp.payment_method}
                    </td>
                    <td className="px-3 py-2.5 font-semibold tabular-nums text-slate-900">
                      ${Number(exp.amount).toFixed(2)}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(exp.id)}
                        className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Log Expense Modal */}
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
                <h2 className="text-sm font-semibold text-slate-900">Log Expense</h2>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleLogExpense} className="space-y-3">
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

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Category
                    </label>
                    <CustomDropdown
                      options={CATEGORY_OPTIONS.filter((c) => c.value !== 'all')}
                      value={category}
                      onChange={setCategory}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Payment Method
                    </label>
                    <CustomDropdown
                      options={PAYMENT_OPTIONS}
                      value={paymentMethod}
                      onChange={setPaymentMethod}
                      className="w-full"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Description
                  </label>
                  <input
                    type="text"
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g., Monthly electricity bill"
                    className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="mb-1 block text-xs font-medium text-slate-700">Payee</label>
                    <input
                      type="text"
                      required
                      value={payee}
                      onChange={(e) => setPayee(e.target.value)}
                      placeholder="e.g., Power Grid"
                      className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Amount ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Date</label>
                  <input
                    type="date"
                    required
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs tabular-nums"
                  />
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
                    {saving ? 'Saving...' : 'Log Expense'}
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
