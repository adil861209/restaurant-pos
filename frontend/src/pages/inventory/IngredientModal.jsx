import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import CustomDropdown from '../../components/ui/CustomDropdown';

export default function IngredientModal({
  open,
  onClose,
  ingredient,
  units,
  branches,
  selectedBranchId,
  onSave,
  saving,
}) {
  const [branchId, setBranchId] = useState('');
  const [name, setName] = useState('');
  const [unitId, setUnitId] = useState('');
  const [stockQty, setStockQty] = useState('0');
  const [alertThreshold, setAlertThreshold] = useState('10');
  const [costPerUnit, setCostPerUnit] = useState('0.00');

  useEffect(() => {
    if (!open) return;

    if (ingredient) {
      setBranchId(String(ingredient.branch_id));
      setName(ingredient.name || '');
      setUnitId(String(ingredient.unit_id || ''));
      setStockQty(String(ingredient.stock_qty ?? '0'));
      setAlertThreshold(String(ingredient.alert_threshold ?? '0'));
      setCostPerUnit(String(ingredient.cost_per_unit ?? '0'));
    } else {
      const defaultBranch =
        selectedBranchId !== 'all' ? String(selectedBranchId) : String(branches[0]?.id || '1');
      const branchUnits = units.filter((u) => String(u.branch_id) === defaultBranch);
      setBranchId(defaultBranch);
      setName('');
      setUnitId(String(branchUnits[0]?.id || units[0]?.id || ''));
      setStockQty('50');
      setAlertThreshold('10');
      setCostPerUnit('1.00');
    }
  }, [open, ingredient, units, branches, selectedBranchId]);

  const branchOptions = branches.map((b) => ({ value: String(b.id), label: b.name }));
  const unitOptions = units
    .filter((u) => !branchId || String(u.branch_id) === String(branchId))
    .map((u) => ({ value: String(u.id), label: `${u.name} (${u.abbreviation})` }));

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      branch_id: Number(branchId),
      name: name.trim(),
      unit_id: Number(unitId),
      stock_qty: Number(stockQty),
      alert_threshold: Number(alertThreshold),
      cost_per_unit: Number(costPerUnit),
    });
  };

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
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                {ingredient ? 'Edit Ingredient' : 'Add Ingredient'}
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {!ingredient && selectedBranchId === 'all' && (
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
                  Ingredient Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Beef Patties (150g)"
                  className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs focus:border-slate-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Unit</label>
                  <CustomDropdown
                    options={unitOptions}
                    value={unitId}
                    onChange={setUnitId}
                    placeholder="Select unit"
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Cost per Unit ($)
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    min="0"
                    required
                    value={costPerUnit}
                    onChange={(e) => setCostPerUnit(e.target.value)}
                    className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs tabular-nums focus:border-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    In Stock Qty
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    min="0"
                    required
                    value={stockQty}
                    onChange={(e) => setStockQty(e.target.value)}
                    className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs tabular-nums focus:border-slate-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Low Stock Threshold
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    min="0"
                    required
                    value={alertThreshold}
                    onChange={(e) => setAlertThreshold(e.target.value)}
                    className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs tabular-nums focus:border-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-8 rounded-lg bg-slate-900 px-4 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Ingredient'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
