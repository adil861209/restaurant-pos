import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import CustomDropdown from '../../components/ui/CustomDropdown';

const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'digital', label: 'Digital' },
  { value: 'bank', label: 'Bank Transfer' },
];

export function NewSupplierModal({ open, onClose, branches, selectedBranchId, onSave, saving }) {
  const [branchId, setBranchId] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  useEffect(() => {
    if (!open) return;
    setBranchId(
      selectedBranchId !== 'all' ? String(selectedBranchId) : String(branches[0]?.id || '1')
    );
    setName('');
    setPhone('');
  }, [open, branches, selectedBranchId]);

  const branchOptions = branches.map((b) => ({ value: String(b.id), label: b.name }));

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/25 backdrop-blur-[1px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            className="relative z-10 w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">New Supplier</h2>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSave({ branch_id: Number(branchId), name: name.trim(), phone: phone.trim() });
              }}
              className="space-y-3"
            >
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
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Supplier Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Fresh Farms Produce"
                  className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs focus:border-slate-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1-555-0100"
                  className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs focus:border-slate-400 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-8 rounded-lg bg-slate-900 px-4 text-xs font-medium text-white disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Supplier'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function StockIntakeModal({
  open,
  onClose,
  supplier,
  suppliers,
  ingredients,
  onSave,
  saving,
}) {
  const [supplierId, setSupplierId] = useState('');
  const [ingredientId, setIngredientId] = useState('');
  const [quantity, setQuantity] = useState('25');
  const [unitCost, setUnitCost] = useState('1.50');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    const activeSupId = supplier ? String(supplier.id) : String(suppliers[0]?.id || '');
    setSupplierId(activeSupId);
    const activeSup = suppliers.find((s) => String(s.id) === activeSupId);
    const branchIngs = ingredients.filter(
      (i) => !activeSup || String(i.branch_id) === String(activeSup.branch_id)
    );
    const firstIng = branchIngs[0] || ingredients[0];
    setIngredientId(String(firstIng?.id || ''));
    setUnitCost(String(firstIng?.cost_per_unit || '1.00'));
    setQuantity('25');
    setNotes('');
  }, [open, supplier, suppliers, ingredients]);

  const activeSup = suppliers.find((s) => String(s.id) === String(supplierId));
  const supplierOptions = suppliers.map((s) => ({ value: String(s.id), label: s.name }));
  const ingredientOptions = ingredients
    .filter((i) => !activeSup || String(i.branch_id) === String(activeSup.branch_id))
    .map((i) => ({
      value: String(i.id),
      label: `${i.name} (${i.unit?.abbreviation || ''})`,
    }));

  const totalAmount = Number(quantity || 0) * Number(unitCost || 0);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/25 backdrop-blur-[1px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Add Stock Intake</h2>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSave(Number(supplierId), {
                  ingredient_id: Number(ingredientId),
                  quantity: Number(quantity),
                  unit_cost: Number(unitCost),
                  notes: notes.trim() || null,
                });
              }}
              className="space-y-3"
            >
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Supplier</label>
                <CustomDropdown
                  options={supplierOptions}
                  value={supplierId}
                  onChange={setSupplierId}
                  className="w-full"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Ingredient</label>
                <CustomDropdown
                  options={ingredientOptions}
                  value={ingredientId}
                  onChange={(val) => {
                    setIngredientId(val);
                    const ing = ingredients.find((i) => String(i.id) === String(val));
                    if (ing) setUnitCost(String(ing.cost_per_unit));
                  }}
                  className="w-full"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Quantity</label>
                  <input
                    type="number"
                    step="0.001"
                    min="0.001"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Unit Cost ($)
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    min="0"
                    required
                    value={unitCost}
                    onChange={(e) => setUnitCost(e.target.value)}
                    className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Invoice # or delivery note"
                  className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                <span className="text-slate-600">Total Added to Khata</span>
                <span className="font-bold tabular-nums text-slate-900">
                  ${totalAmount.toFixed(2)}
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-8 rounded-lg bg-slate-900 px-4 text-xs font-medium text-white disabled:opacity-50"
                >
                  {saving ? 'Recording...' : 'Record Stock Intake'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function PayKhataModal({ open, onClose, supplier, onSave, saving }) {
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (open && supplier) {
      setAmount(String(Number(supplier.balance_due || 0).toFixed(2)));
      setPaymentMethod('cash');
      setNotes('');
    }
  }, [open, supplier]);

  return (
    <AnimatePresence>
      {open && supplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/25 backdrop-blur-[1px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            className="relative z-10 w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Pay Khata — {supplier.name}
                </h2>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  Current Balance Due: ${Number(supplier.balance_due).toFixed(2)}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSave(supplier.id, {
                  amount: Number(amount),
                  payment_method: paymentMethod,
                  notes: notes.trim() || null,
                });
              }}
              className="space-y-3"
            >
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Payment Amount ($)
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
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Payment Method
                </label>
                <CustomDropdown
                  options={PAYMENT_METHODS}
                  value={paymentMethod}
                  onChange={setPaymentMethod}
                  className="w-full"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional reference"
                  className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-8 rounded-lg bg-emerald-600 px-4 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {saving ? 'Processing...' : 'Confirm Payment'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
