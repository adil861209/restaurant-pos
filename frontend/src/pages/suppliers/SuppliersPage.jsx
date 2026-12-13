import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Banknote, PackagePlus, Plus, Search, Truck } from 'lucide-react';
import apiClient from '../../api/client';
import { useBranch } from '../../context/BranchContext';
import { useToast } from '../../context/ToastContext';
import { NewSupplierModal, PayKhataModal, StockIntakeModal } from './SupplierModals';

export default function SuppliersPage() {
  const { branches, selectedBranchId } = useBranch();
  const { addToast } = useToast();

  const [suppliers, setSuppliers] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [newSupplierOpen, setNewSupplierOpen] = useState(false);
  const [intakeModal, setIntakeModal] = useState({ open: false, supplier: null });
  const [payModal, setPayModal] = useState({ open: false, supplier: null });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/suppliers');
      const data = res.data || {};
      setSuppliers(data.suppliers || []);
      setIngredients(data.ingredients || []);
      setPurchases(data.purchases || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, selectedBranchId]);

  const filteredSuppliers = useMemo(() => {
    if (!search.trim()) return suppliers;
    const q = search.toLowerCase();
    return suppliers.filter(
      (s) => s.name.toLowerCase().includes(q) || (s.phone || '').toLowerCase().includes(q)
    );
  }, [suppliers, search]);

  const handleCreateSupplier = async (payload) => {
    setSaving(true);
    try {
      await apiClient.post('/suppliers', payload);
      addToast({ type: 'success', title: 'Supplier Added', message: 'Created in Khata ledger.' });
      setNewSupplierOpen(false);
      loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleRecordPurchase = async (supplierId, payload) => {
    setSaving(true);
    try {
      await apiClient.post(`/suppliers/${supplierId}/purchases`, payload);
      addToast({
        type: 'success',
        title: 'Stock Intake Recorded',
        message: 'Ingredient stock & supplier Khata updated.',
      });
      setIntakeModal({ open: false, supplier: null });
      loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleRecordPayment = async (supplierId, payload) => {
    setSaving(true);
    try {
      await apiClient.post(`/suppliers/${supplierId}/payments`, payload);
      addToast({
        type: 'success',
        title: 'Khata Payment Logged',
        message: 'Balance reduced and expense auto-logged.',
      });
      setPayModal({ open: false, supplier: null });
      loadData();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header + Sub-nav */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">
            Suppliers &amp; Khata Ledger
          </h1>
          <p className="text-xs text-slate-500">
            Manage supplier balances, log stock intakes, and record Khata payouts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/expenses"
            className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            View Expenses Ledger
          </Link>
          <button
            type="button"
            onClick={() => setNewSupplierOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" /> New Supplier
          </button>
          <button
            type="button"
            onClick={() => setIntakeModal({ open: true, supplier: null })}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-medium text-white hover:bg-slate-800"
          >
            <PackagePlus className="h-3.5 w-3.5" /> Add Stock Intake
          </button>
        </div>
      </div>

      {/* Main Khata Table */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-slate-900">Supplier Ledger (Khata)</h2>
          <div className="relative w-64">
            <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search suppliers..."
              className="h-7 w-full rounded-lg border border-slate-200 pr-2.5 pl-8 text-xs focus:border-slate-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-3 py-2">Supplier Name</th>
                <th className="px-3 py-2">Contact</th>
                <th className="px-3 py-2">Total Billed</th>
                <th className="px-3 py-2">Balance Due (Khata)</th>
                <th className="px-3 py-2">Last Payment</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-3 py-8 text-center text-slate-400">
                    Loading suppliers...
                  </td>
                </tr>
              ) : filteredSuppliers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-8 text-center text-slate-400">
                    No suppliers found.
                  </td>
                </tr>
              ) : (
                filteredSuppliers.map((sup) => {
                  const due = Number(sup.balance_due || 0);
                  const settled = due <= 0;
                  return (
                    <tr key={sup.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5">
                        <p className="font-semibold text-slate-900">{sup.name}</p>
                        {sup.branch?.name && (
                          <p className="text-[10px] text-slate-400">{sup.branch.name}</p>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">{sup.phone || '—'}</td>
                      <td className="px-3 py-2.5 font-medium tabular-nums text-slate-800">
                        ${Number(sup.total_billed || 0).toFixed(2)}
                      </td>
                      <td
                        className={`px-3 py-2.5 font-bold tabular-nums ${
                          settled ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        ${due.toFixed(2)}
                      </td>
                      <td className="px-3 py-2.5 tabular-nums text-slate-500">
                        {sup.payments_max_payment_date || '—'}
                      </td>
                      <td className="px-3 py-2.5">
                        {settled ? (
                          <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                            Settled
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                            Outstanding
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPayModal({ open: true, supplier: sup })}
                            disabled={settled}
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                          >
                            <Banknote className="h-3 w-3" /> Pay Khata
                          </button>
                          <button
                            type="button"
                            onClick={() => setIntakeModal({ open: true, supplier: sup })}
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Truck className="h-3 w-3" /> Log Stock
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Stock Purchases */}
      {purchases.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="mb-2.5 text-xs font-semibold text-slate-900">Recent Stock Intakes</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Supplier</th>
                  <th className="px-3 py-2">Ingredient</th>
                  <th className="px-3 py-2">Qty</th>
                  <th className="px-3 py-2">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {purchases.slice(0, 8).map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-2 tabular-nums text-slate-500">{p.purchase_date}</td>
                    <td className="px-3 py-2 font-medium text-slate-800">{p.supplier?.name}</td>
                    <td className="px-3 py-2 text-slate-700">{p.ingredient?.name}</td>
                    <td className="px-3 py-2 tabular-nums text-slate-600">{Number(p.quantity)}</td>
                    <td className="px-3 py-2 font-semibold tabular-nums text-slate-900">
                      ${Number(p.total_amount).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <NewSupplierModal
        open={newSupplierOpen}
        onClose={() => setNewSupplierOpen(false)}
        branches={branches}
        selectedBranchId={selectedBranchId}
        onSave={handleCreateSupplier}
        saving={saving}
      />

      <StockIntakeModal
        open={intakeModal.open}
        onClose={() => setIntakeModal({ open: false, supplier: null })}
        supplier={intakeModal.supplier}
        suppliers={suppliers}
        ingredients={ingredients}
        onSave={handleRecordPurchase}
        saving={saving}
      />

      <PayKhataModal
        open={payModal.open}
        onClose={() => setPayModal({ open: false, supplier: null })}
        supplier={payModal.supplier}
        onSave={handleRecordPayment}
        saving={saving}
      />
    </div>
  );
}
