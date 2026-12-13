import { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, Pencil, Plus, Search, Tag, Trash2 } from 'lucide-react';
import apiClient from '../../api/client';
import CustomDropdown from '../../components/ui/CustomDropdown';
import { useBranch } from '../../context/BranchContext';
import { useToast } from '../../context/ToastContext';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const BUNDLE_TYPES = [
  { value: 'combo', label: 'Combo Bundle' },
  { value: 'happy_hour', label: 'Happy Hour' },
  { value: 'bogo', label: 'Buy One Get One' },
  { value: 'seasonal', label: 'Seasonal Promo' },
];
const DISCOUNT_TYPES = [
  { value: 'percentage', label: 'Percentage (%)' },
  { value: 'fixed', label: 'Fixed Amount ($)' },
];

export default function DealsPage() {
  const { branches, selectedBranchId } = useBranch();
  const { addToast } = useToast();

  const [deals, setDeals] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeOnly, setActiveOnly] = useState(false);

  // Form state
  const [editingDealId, setEditingDealId] = useState(null);
  const [branchId, setBranchId] = useState('');
  const [name, setName] = useState('');
  const [bundleType, setBundleType] = useState('combo');
  const [discountType, setDiscountType] = useState('percentage');
  const [discountValue, setDiscountValue] = useState('15');
  const [activeDays, setActiveDays] = useState(DAYS);
  const [startTime, setStartTime] = useState('11:00');
  const [endTime, setEndTime] = useState('15:00');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedItems, setSelectedItems] = useState([]);
  const [pickerVariationId, setPickerVariationId] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [dealsRes, productsRes] = await Promise.all([
        apiClient.get('/deals'),
        apiClient.get('/products'),
      ]);
      setDeals(dealsRes.data || []);
      setProducts(productsRes.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, selectedBranchId]);

  const allVariations = useMemo(() => {
    return products.flatMap((p) =>
      (p.variations || []).map((v) => ({
        id: v.id,
        branch_id: p.branch_id,
        label: `${p.name} [${v.name}]`,
        price: Number(v.selling_price || 0),
      }))
    );
  }, [products]);

  const resetForm = useCallback(() => {
    const defaultBranch =
      selectedBranchId !== 'all' ? String(selectedBranchId) : String(branches[0]?.id || '1');
    setEditingDealId(null);
    setBranchId(defaultBranch);
    setName('');
    setBundleType('combo');
    setDiscountType('percentage');
    setDiscountValue('15');
    setActiveDays(DAYS);
    setStartTime('11:00');
    setEndTime('15:00');
    setStartDate('');
    setEndDate('');
    setSelectedItems([]);
  }, [selectedBranchId, branches]);

  useEffect(() => {
    if (!editingDealId) {
      const defaultBranch =
        selectedBranchId !== 'all' ? String(selectedBranchId) : String(branches[0]?.id || '1');
      setBranchId(defaultBranch);
    }
  }, [selectedBranchId, branches, editingDealId]);

  useEffect(() => {
    const matching = allVariations.filter(
      (v) => !branchId || String(v.branch_id) === String(branchId)
    );
    if (matching.length > 0) {
      setPickerVariationId((prev) =>
        matching.some((m) => String(m.id) === String(prev)) ? prev : String(matching[0].id)
      );
    }
  }, [allVariations, branchId]);

  const handleEditDeal = (deal) => {
    setEditingDealId(deal.id);
    setBranchId(String(deal.branch_id));
    setName(deal.name);
    setBundleType(deal.bundle_type || 'combo');
    setDiscountType(deal.discount_type || 'percentage');
    setDiscountValue(String(deal.discount_value ?? '0'));
    setActiveDays(deal.active_days_json?.length ? deal.active_days_json : DAYS);
    setStartTime(deal.start_time || '');
    setEndTime(deal.end_time || '');
    setStartDate(deal.start_date || '');
    setEndDate(deal.end_date || '');
    setSelectedItems(
      (deal.items || []).map((item) => ({
        product_variation_id: item.product_variation_id,
        quantity: item.quantity,
        label: `${item.variation?.product?.name || 'Item'} [${item.variation?.name || ''}]`,
        price: Number(item.variation?.selling_price || 0),
      }))
    );
  };

  const handleAddVariationToDeal = () => {
    const found = allVariations.find((v) => String(v.id) === String(pickerVariationId));
    if (!found) return;

    setSelectedItems((prev) => {
      const existing = prev.find((i) => i.product_variation_id === found.id);
      if (existing) {
        return prev.map((i) =>
          i.product_variation_id === found.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          product_variation_id: found.id,
          quantity: 1,
          label: found.label,
          price: found.price,
        },
      ];
    });
  };

  const regularTotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [selectedItems]
  );

  const calculatedDealPrice = useMemo(() => {
    const val = Number(discountValue || 0);
    if (discountType === 'percentage') {
      return Math.max(0, regularTotal * (1 - val / 100));
    }
    return Math.max(0, regularTotal - val);
  }, [regularTotal, discountType, discountValue]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (selectedItems.length === 0) {
      addToast({
        type: 'error',
        title: 'Missing Items',
        message: 'Select at least one product size for this deal.',
      });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        branch_id: Number(branchId),
        name: name.trim(),
        bundle_type: bundleType,
        discount_type: discountType,
        discount_value: Number(discountValue || 0),
        deal_price: Number(calculatedDealPrice.toFixed(2)),
        active_days_json: activeDays,
        start_time: startTime || null,
        end_time: endTime || null,
        start_date: startDate || null,
        end_date: endDate || null,
        items: selectedItems.map((i) => ({
          product_variation_id: i.product_variation_id,
          quantity: i.quantity,
        })),
      };

      if (editingDealId) {
        await apiClient.put(`/deals/${editingDealId}`, payload);
        addToast({ type: 'success', title: 'Deal Updated', message: 'Deal saved.' });
      } else {
        await apiClient.post('/deals', payload);
        addToast({ type: 'success', title: 'Deal Created', message: 'New deal published.' });
      }
      resetForm();
      loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleToggleDeal = async (deal) => {
    await apiClient.patch(`/deals/${deal.id}/toggle-active`);
    setDeals((prev) =>
      prev.map((d) => (d.id === deal.id ? { ...d, is_active: !d.is_active } : d))
    );
  };

  const handleDeleteDeal = async (deal) => {
    await apiClient.delete(`/deals/${deal.id}`);
    addToast({ type: 'info', title: 'Deleted', message: `${deal.name} removed.` });
    if (editingDealId === deal.id) resetForm();
    loadData();
  };

  const filteredDeals = useMemo(() => {
    return deals.filter((d) => {
      if (activeOnly && !d.is_active) return false;
      if (search.trim() && !d.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [deals, activeOnly, search]);

  const activeCount = deals.filter((d) => d.is_active).length;
  const avgDiscount = deals.length
    ? (
        deals.reduce((sum, d) => {
          const reg = Number(d.regular_total || 0);
          const dp = Number(d.deal_price || 0);
          return sum + (reg > 0 ? ((reg - dp) / reg) * 100 : 0);
        }, 0) / deals.length
      ).toFixed(1)
    : '0.0';

  const variationPickerOptions = allVariations
    .filter((v) => !branchId || String(v.branch_id) === String(branchId))
    .map((v) => ({ value: String(v.id), label: `${v.label} ($${v.price.toFixed(2)})` }));

  const branchOptions = branches.map((b) => ({ value: String(b.id), label: b.name }));

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">
            Deals &amp; Promotions
          </h1>
          <p className="text-xs text-slate-500">
            Create combo bundles, percentage discounts, and scheduled happy hour deals.
          </p>
        </div>
        <button
          type="button"
          onClick={resetForm}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-medium text-white hover:bg-slate-800"
        >
          <Plus className="h-3.5 w-3.5" />
          New Deal
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Active Deals</p>
          <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
            {activeCount} Active
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Avg. Bundle Savings</p>
          <p className="mt-1 text-lg font-bold tabular-nums text-emerald-700">{avgDiscount}%</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Total Configured</p>
          <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
            {deals.length} Deals
          </p>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left: Deals Table */}
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search deals or combos..."
                className="h-8 w-full rounded-lg border border-slate-200 pr-2.5 pl-8 text-xs focus:border-slate-400 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setActiveOnly((v) => !v)}
              className={`h-8 rounded-lg border px-3 text-xs font-medium transition-colors ${
                activeOnly
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              Active Only
            </button>
          </div>

          <div className="space-y-2.5">
            {loading ? (
              <p className="py-8 text-center text-xs text-slate-400">Loading deals...</p>
            ) : filteredDeals.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">No deals configured yet.</p>
            ) : (
              filteredDeals.map((deal) => {
                const reg = Number(deal.regular_total || 0);
                const dp = Number(deal.deal_price || 0);
                const pct = reg > 0 ? Math.round(((reg - dp) / reg) * 100) : 0;

                return (
                  <div
                    key={deal.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 transition-colors hover:border-slate-300"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <Tag className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                        <p className="truncate text-xs font-semibold text-slate-900">{deal.name}</p>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 capitalize">
                          {deal.bundle_type.replace('_', ' ')}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {(deal.items || []).map((item) => (
                          <span
                            key={item.id}
                            className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] text-slate-700"
                          >
                            {item.quantity}x {item.variation?.product?.name} ({item.variation?.name})
                          </span>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {(deal.active_days_json || []).join(', ') || 'Daily'}
                        </span>
                        {deal.start_time && deal.end_time && (
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock className="h-3 w-3" />
                            {deal.start_time} – {deal.end_time}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right tabular-nums">
                        <p className="text-[11px] text-slate-400 line-through">
                          ${reg.toFixed(2)}
                        </p>
                        <p className="text-sm font-bold text-slate-900">${dp.toFixed(2)}</p>
                        <p className="text-[10px] font-semibold text-emerald-700">{pct}% Off</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleDeal(deal)}
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                          deal.is_active ? 'bg-slate-900' : 'bg-slate-300'
                        }`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                            deal.is_active ? 'translate-x-4.5' : 'translate-x-1'
                          }`}
                        />
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleEditDeal(deal)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDeal(deal)}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Create / Edit Deal Form */}
        <form
          onSubmit={handleSubmit}
          className="h-fit space-y-3 rounded-xl border border-slate-200 bg-white p-4 lg:col-span-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-900">
              {editingDealId ? 'Edit Deal' : 'Create New Deal'}
            </h2>
            {editingDealId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-[11px] font-medium text-slate-500 hover:text-slate-900"
              >
                Cancel Edit
              </button>
            )}
          </div>

          {!editingDealId && selectedBranchId === 'all' && (
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-700">Branch</label>
              <CustomDropdown
                options={branchOptions}
                value={branchId}
                onChange={setBranchId}
                className="w-full"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-700">Deal Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Lunch Smash Combo"
              className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-700">Bundle Type</label>
            <CustomDropdown
              options={BUNDLE_TYPES}
              value={bundleType}
              onChange={setBundleType}
              className="w-full"
            />
          </div>

          {/* Product Size Picker */}
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <label className="block text-[11px] font-semibold text-slate-700">
              Selected Product Sizes
            </label>
            <div className="flex gap-2">
              <CustomDropdown
                options={variationPickerOptions}
                value={pickerVariationId}
                onChange={setPickerVariationId}
                placeholder="Choose product size"
                className="flex-1"
              />
              <button
                type="button"
                onClick={handleAddVariationToDeal}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>

            {selectedItems.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {selectedItems.map((item) => (
                  <div
                    key={item.product_variation_id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  >
                    <span className="truncate font-medium text-slate-800">{item.label}</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) =>
                          setSelectedItems((prev) =>
                            prev.map((i) =>
                              i.product_variation_id === item.product_variation_id
                                ? { ...i, quantity: Math.max(1, Number(e.target.value)) }
                                : i
                            )
                          )
                        }
                        className="h-6 w-12 rounded border border-slate-200 px-1.5 text-center text-xs tabular-nums"
                      />
                      <span className="w-14 text-right tabular-nums text-slate-600">
                        ${(item.price * item.quantity).toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedItems((prev) =>
                            prev.filter(
                              (i) => i.product_variation_id !== item.product_variation_id
                            )
                          )
                        }
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Discount & Pricing */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-700">
                Discount Type
              </label>
              <CustomDropdown
                options={DISCOUNT_TYPES}
                value={discountType}
                onChange={setDiscountType}
                className="w-full"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-700">
                Discount Value
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs tabular-nums focus:border-slate-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <div>
              <p className="text-[11px] font-medium text-slate-500">Deal Price</p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                Regular: ${regularTotal.toFixed(2)} &bull; Saves $
                {Math.max(0, regularTotal - calculatedDealPrice).toFixed(2)}
              </p>
            </div>
            <p className="text-base font-bold tabular-nums text-slate-900">
              ${calculatedDealPrice.toFixed(2)}
            </p>
          </div>

          {/* Scheduling */}
          <div className="space-y-2">
            <label className="block text-[11px] font-medium text-slate-700">Active Days</label>
            <div className="flex flex-wrap gap-1">
              {DAYS.map((day) => {
                const selected = activeDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() =>
                      setActiveDays((prev) =>
                        prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
                      )
                    }
                    className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                      selected
                        ? 'bg-slate-900 text-white'
                        : 'border border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10px] font-medium text-slate-500">
                  Start Time
                </label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="h-8 w-full rounded-lg border border-slate-200 px-2 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-medium text-slate-500">
                  End Time
                </label>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="h-8 w-full rounded-lg border border-slate-200 px-2 text-xs tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10px] font-medium text-slate-500">
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-8 w-full rounded-lg border border-slate-200 px-2 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-medium text-slate-500">
                  End Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-8 w-full rounded-lg border border-slate-200 px-2 text-xs tabular-nums"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="h-8 w-full rounded-lg bg-slate-900 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {saving ? 'Saving...' : editingDealId ? 'Update Deal' : 'Create Deal'}
          </button>
        </form>
      </div>
    </div>
  );
}
