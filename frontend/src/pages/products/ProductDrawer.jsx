import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, Trash2, X } from 'lucide-react';
import CustomDropdown from '../../components/ui/CustomDropdown';

export default function ProductDrawer({
  open,
  onClose,
  product,
  categories,
  branches,
  selectedBranchId,
  onSave,
  saving,
}) {
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [image, setImage] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [variations, setVariations] = useState([
    { name: 'Regular', cost_price: '0.00', selling_price: '0.00' },
  ]);
  const [addons, setAddons] = useState([]);

  useEffect(() => {
    if (!open) return;

    if (product) {
      setName(product.name || '');
      setSku(product.sku || '');
      setCategoryId(String(product.category_id || ''));
      setBranchId(String(product.branch_id || ''));
      setImage(product.image || '');
      setIsActive(Boolean(product.is_active));
      setVariations(
        product.variations?.length
          ? product.variations.map((v) => ({
              id: v.id,
              name: v.name,
              cost_price: String(v.cost_price),
              selling_price: String(v.selling_price),
            }))
          : [{ name: 'Regular', cost_price: '0.00', selling_price: '0.00' }]
      );
      setAddons(
        product.addons?.length
          ? product.addons.map((a) => ({
              id: a.id,
              name: a.name,
              price: String(a.price),
              is_active: Boolean(a.is_active),
            }))
          : []
      );
    } else {
      const defaultBranch =
        selectedBranchId !== 'all' ? String(selectedBranchId) : String(branches[0]?.id || '1');
      const branchCats = categories.filter((c) => String(c.branch_id) === defaultBranch);
      setName('');
      setSku(`SKU-${Math.floor(1000 + Math.random() * 9000)}`);
      setBranchId(defaultBranch);
      setCategoryId(String(branchCats[0]?.id || categories[0]?.id || ''));
      setImage('');
      setIsActive(true);
      setVariations([{ name: 'Regular', cost_price: '1.50', selling_price: '5.99' }]);
      setAddons([]);
    }
  }, [open, product, categories, branches, selectedBranchId]);

  const categoryOptions = categories
    .filter((c) => !branchId || String(c.branch_id) === String(branchId))
    .map((c) => ({ value: String(c.id), label: c.name }));

  const branchOptions = branches.map((b) => ({ value: String(b.id), label: b.name }));

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      branch_id: Number(branchId),
      category_id: Number(categoryId),
      name: name.trim(),
      sku: sku.trim(),
      image: image.trim() || null,
      is_active: isActive,
      variations: variations.map((v) => ({
        ...(v.id ? { id: v.id } : {}),
        name: v.name.trim(),
        cost_price: Number(v.cost_price || 0),
        selling_price: Number(v.selling_price || 0),
      })),
      addons: addons
        .filter((a) => a.name.trim())
        .map((a) => ({
          ...(a.id ? { id: a.id } : {}),
          name: a.name.trim(),
          price: Number(a.price || 0),
          is_active: a.is_active ?? true,
        })),
    });
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/25 backdrop-blur-[1px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {product ? `Edit Product: ${product.name}` : 'Add New Product'}
                </h2>
                <p className="text-[11px] text-slate-500">
                  Configure sizes, cost/selling prices, and optional add-ons.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 space-y-4 overflow-y-auto p-5">
                {!product && selectedBranchId === 'all' && (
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
                  <div className="col-span-2">
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Product Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Classic Beef Burger"
                      className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">SKU</label>
                    <input
                      type="text"
                      required
                      value={sku}
                      onChange={(e) => setSku(e.target.value)}
                      className="h-8 w-full rounded-lg border border-slate-200 px-2.5 font-mono text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Category</label>
                  <CustomDropdown
                    options={categoryOptions}
                    value={categoryId}
                    onChange={setCategoryId}
                    placeholder="Select category"
                    className="w-full"
                  />
                </div>

                {/* Sizes & Variations */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800">
                      Sizes &amp; Variations
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setVariations((prev) => [
                          ...prev,
                          { name: '', cost_price: '0.00', selling_price: '0.00' },
                        ])
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Plus className="h-3 w-3" /> Add Size
                    </button>
                  </div>

                  <div className="space-y-2">
                    <div className="grid grid-cols-12 gap-2 px-1 text-[10px] font-semibold text-slate-500 uppercase">
                      <span className="col-span-5">Size</span>
                      <span className="col-span-3">Cost ($)</span>
                      <span className="col-span-3">Price ($)</span>
                      <span className="col-span-1" />
                    </div>
                    {variations.map((v, idx) => (
                      <div key={idx} className="grid grid-cols-12 items-center gap-2">
                        <input
                          type="text"
                          required
                          placeholder="S / M / L"
                          value={v.name}
                          onChange={(e) => {
                            const next = [...variations];
                            next[idx].name = e.target.value;
                            setVariations(next);
                          }}
                          className="col-span-5 h-7 rounded-md border border-slate-200 bg-white px-2 text-xs focus:border-slate-400 focus:outline-none"
                        />
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          required
                          value={v.cost_price}
                          onChange={(e) => {
                            const next = [...variations];
                            next[idx].cost_price = e.target.value;
                            setVariations(next);
                          }}
                          className="col-span-3 h-7 rounded-md border border-slate-200 bg-white px-2 text-xs tabular-nums focus:border-slate-400 focus:outline-none"
                        />
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          required
                          value={v.selling_price}
                          onChange={(e) => {
                            const next = [...variations];
                            next[idx].selling_price = e.target.value;
                            setVariations(next);
                          }}
                          className="col-span-3 h-7 rounded-md border border-slate-200 bg-white px-2 text-xs tabular-nums focus:border-slate-400 focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={variations.length === 1}
                          onClick={() =>
                            setVariations((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="col-span-1 flex h-7 items-center justify-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Add-ons */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800">Add-ons &amp; Modifiers</span>
                    <button
                      type="button"
                      onClick={() =>
                        setAddons((prev) => [...prev, { name: '', price: '1.00', is_active: true }])
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Plus className="h-3 w-3" /> Add Modifier
                    </button>
                  </div>

                  {addons.length === 0 ? (
                    <p className="text-[11px] text-slate-400">No add-ons attached to this item.</p>
                  ) : (
                    <div className="space-y-2">
                      {addons.map((a, idx) => (
                        <div key={idx} className="grid grid-cols-12 items-center gap-2">
                          <input
                            type="text"
                            placeholder="e.g., Extra Cheese"
                            value={a.name}
                            onChange={(e) => {
                              const next = [...addons];
                              next[idx].name = e.target.value;
                              setAddons(next);
                            }}
                            className="col-span-7 h-7 rounded-md border border-slate-200 bg-white px-2 text-xs focus:border-slate-400 focus:outline-none"
                          />
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={a.price}
                            onChange={(e) => {
                              const next = [...addons];
                              next[idx].price = e.target.value;
                              setAddons(next);
                            }}
                            className="col-span-4 h-7 rounded-md border border-slate-200 bg-white px-2 text-xs tabular-nums focus:border-slate-400 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setAddons((prev) => prev.filter((_, i) => i !== idx))}
                            className="col-span-1 flex h-7 items-center justify-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Status */}
                <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5">
                  <div>
                    <p className="text-xs font-medium text-slate-800">Active on POS</p>
                    <p className="text-[11px] text-slate-500">Show this product in the POS terminal</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsActive((v) => !v)}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      isActive ? 'bg-slate-900' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        isActive ? 'translate-x-4.5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-3.5">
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
                  {saving ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
