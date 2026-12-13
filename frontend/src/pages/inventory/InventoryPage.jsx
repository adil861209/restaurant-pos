import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Pencil, Plus, Save, Search, Trash2 } from 'lucide-react';
import apiClient from '../../api/client';
import CustomDropdown from '../../components/ui/CustomDropdown';
import { useBranch } from '../../context/BranchContext';
import { useToast } from '../../context/ToastContext';
import IngredientModal from './IngredientModal';

export default function InventoryPage() {
  const { branches, selectedBranchId } = useBranch();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState('stock');
  const [units, setUnits] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [variations, setVariations] = useState([]);
  const [autoInventory, setAutoInventory] = useState(true);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingIngredient, setEditingIngredient] = useState(null);
  const [savingIngredient, setSavingIngredient] = useState(false);

  // Recipe Builder state
  const [selectedVariationId, setSelectedVariationId] = useState('');
  const [recipeRows, setRecipeRows] = useState([]);
  const [savingRecipe, setSavingRecipe] = useState(false);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/inventory');
      const data = res.data || {};
      setUnits(data.units || []);
      setIngredients(data.ingredients || []);
      const vars = data.variations || [];
      setVariations(vars);
      setAutoInventory(Boolean(data.auto_inventory_enabled));

      if (vars.length > 0) {
        setSelectedVariationId((prev) =>
          vars.some((v) => String(v.id) === String(prev)) ? prev : String(vars[0].id)
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory, selectedBranchId]);

  const selectedVariation = useMemo(
    () => variations.find((v) => String(v.id) === String(selectedVariationId)) || null,
    [variations, selectedVariationId]
  );

  useEffect(() => {
    if (!selectedVariation) {
      setRecipeRows([]);
      return;
    }
    setRecipeRows(
      (selectedVariation.recipes || []).map((r) => ({
        ingredient_id: String(r.ingredient_id),
        quantity_required: String(Number(r.quantity_required)),
      }))
    );
  }, [selectedVariation]);

  const lowStockIngredients = useMemo(
    () => ingredients.filter((i) => Number(i.stock_qty) <= Number(i.alert_threshold)),
    [ingredients]
  );

  const displayedIngredients = useMemo(() => {
    const base = activeTab === 'alerts' ? lowStockIngredients : ingredients;
    if (!search.trim()) return base;
    const q = search.toLowerCase();
    return base.filter((i) => i.name.toLowerCase().includes(q));
  }, [activeTab, ingredients, lowStockIngredients, search]);

  const handleToggleAutoInventory = async () => {
    const next = !autoInventory;
    setAutoInventory(next);
    await apiClient.post('/inventory/auto-toggle', {
      enabled: next,
      ...(selectedBranchId !== 'all' ? { branch_id: Number(selectedBranchId) } : {}),
    });
    addToast({
      type: 'info',
      title: 'Auto Stock Updates',
      message: `Auto-deduction is now ${next ? 'ON' : 'OFF'}.`,
    });
  };

  const handleSaveIngredient = async (payload) => {
    setSavingIngredient(true);
    try {
      if (editingIngredient) {
        await apiClient.put(`/ingredients/${editingIngredient.id}`, payload);
        addToast({ type: 'success', title: 'Updated', message: 'Ingredient updated.' });
      } else {
        await apiClient.post('/ingredients', payload);
        addToast({ type: 'success', title: 'Added', message: 'Ingredient added to stock.' });
      }
      setModalOpen(false);
      setEditingIngredient(null);
      loadInventory();
    } finally {
      setSavingIngredient(false);
    }
  };

  const handleDeleteIngredient = async (ing) => {
    await apiClient.delete(`/ingredients/${ing.id}`);
    addToast({ type: 'info', title: 'Removed', message: `${ing.name} deleted.` });
    loadInventory();
  };

  // Recipe Builder calculations
  const recipeBreakdown = useMemo(() => {
    let totalCost = 0;
    const rows = recipeRows.map((row) => {
      const ing = ingredients.find((i) => String(i.id) === String(row.ingredient_id));
      const qty = Number(row.quantity_required || 0);
      const lineCost = ing ? Number(ing.cost_per_unit) * qty : 0;
      totalCost += lineCost;
      return { ...row, ingredient: ing, lineCost };
    });

    const sellingPrice = Number(selectedVariation?.selling_price || 0);
    const marginPct =
      sellingPrice > 0 ? (((sellingPrice - totalCost) / sellingPrice) * 100).toFixed(1) : '0.0';

    return { rows, totalCost, sellingPrice, marginPct };
  }, [recipeRows, ingredients, selectedVariation]);

  const handleSaveRecipe = async () => {
    if (!selectedVariation) return;
    setSavingRecipe(true);
    try {
      await apiClient.put(`/recipes/${selectedVariation.id}`, {
        items: recipeRows
          .filter((r) => r.ingredient_id && Number(r.quantity_required) > 0)
          .map((r) => ({
            ingredient_id: Number(r.ingredient_id),
            quantity_required: Number(r.quantity_required),
          })),
      });
      addToast({
        type: 'success',
        title: 'Recipe Saved',
        message: `Updated recipe & cost for ${selectedVariation.product?.name} (${selectedVariation.name}).`,
      });
      loadInventory();
    } finally {
      setSavingRecipe(false);
    }
  };

  const variationOptions = variations.map((v) => ({
    value: String(v.id),
    label: `${v.product?.name || 'Product'} [${v.name}]`,
  }));

  const ingredientOptions = ingredients
    .filter(
      (i) => !selectedVariation || String(i.branch_id) === String(selectedVariation.branch_id)
    )
    .map((i) => ({
      value: String(i.id),
      label: `${i.name} (${i.unit?.abbreviation || ''})`,
    }));

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-slate-900">
              Inventory &amp; Recipe Engine
            </h1>
            <p className="text-xs text-slate-500">
              Track raw ingredient stock and link recipes for automatic POS deduction.
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggleAutoInventory}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              autoInventory
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-slate-100 text-slate-600'
            }`}
          >
            <span>Auto Stock Updates: {autoInventory ? 'ON' : 'OFF'}</span>
            <span
              className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                autoInventory ? 'bg-emerald-600' : 'bg-slate-400'
              }`}
            >
              <span
                className={`inline-block h-2.5 w-2.5 transform rounded-full bg-white transition-transform ${
                  autoInventory ? 'translate-x-3.5' : 'translate-x-1'
                }`}
              />
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingIngredient(null);
            setModalOpen(true);
          }}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-medium text-white shadow-2xs hover:bg-slate-800"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Ingredient
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('stock')}
          className={`border-b-2 px-3 py-2 text-xs font-medium ${
            activeTab === 'stock'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Ingredients Stock ({ingredients.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('units')}
          className={`border-b-2 px-3 py-2 text-xs font-medium ${
            activeTab === 'units'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Units Management ({units.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('alerts')}
          className={`border-b-2 px-3 py-2 text-xs font-medium ${
            activeTab === 'alerts'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Stock Alerts{' '}
          <span className="ml-1 rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
            {lowStockIngredients.length} Critical
          </span>
        </button>
      </div>

      {activeTab === 'units' ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-2.5">Unit Name</th>
                <th className="px-4 py-2.5">Abbreviation</th>
                <th className="px-4 py-2.5">Branch ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {units.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2.5 font-medium text-slate-900">{u.name}</td>
                  <td className="px-4 py-2.5 font-mono text-slate-600">{u.abbreviation}</td>
                  <td className="px-4 py-2.5 tabular-nums text-slate-500">#{u.branch_id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Left: Ingredients Table */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-slate-900">
                Ingredients &amp; Raw Materials Stock
              </h2>
              <div className="relative w-56">
                <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search ingredients..."
                  className="h-7 w-full rounded-lg border border-slate-200 pr-2.5 pl-8 text-xs focus:border-slate-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500 uppercase">
                  <tr>
                    <th className="px-3 py-2">Ingredient</th>
                    <th className="px-3 py-2">In Stock</th>
                    <th className="px-3 py-2">Threshold</th>
                    <th className="px-3 py-2">Unit Cost</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-3 py-6 text-center text-slate-400">
                        Loading ingredients...
                      </td>
                    </tr>
                  ) : displayedIngredients.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-3 py-6 text-center text-slate-400">
                        No ingredients found.
                      </td>
                    </tr>
                  ) : (
                    displayedIngredients.map((ing) => {
                      const isLow = Number(ing.stock_qty) <= Number(ing.alert_threshold);
                      return (
                        <tr key={ing.id} className="hover:bg-slate-50/70">
                          <td className="px-3 py-2.5">
                            <p className="font-medium text-slate-900">{ing.name}</p>
                            {ing.branch?.name && (
                              <p className="text-[10px] text-slate-400">{ing.branch.name}</p>
                            )}
                          </td>
                          <td className="px-3 py-2.5 font-medium tabular-nums text-slate-800">
                            {Number(ing.stock_qty)} {ing.unit?.abbreviation || ''}
                          </td>
                          <td className="px-3 py-2.5 tabular-nums text-slate-500">
                            {Number(ing.alert_threshold)} {ing.unit?.abbreviation || ''}
                          </td>
                          <td className="px-3 py-2.5 tabular-nums text-slate-700">
                            ${Number(ing.cost_per_unit).toFixed(4)}
                          </td>
                          <td className="px-3 py-2.5">
                            {isLow ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                <AlertTriangle className="h-3 w-3" /> Low Stock
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                In Stock
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingIngredient(ing);
                                  setModalOpen(true);
                                }}
                                className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteIngredient(ing)}
                                className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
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

          {/* Right: Recipe Builder */}
          <div className="flex flex-col justify-between space-y-4 rounded-xl border border-slate-200 bg-white p-4 lg:col-span-5">
            <div className="space-y-3">
              <div>
                <h2 className="text-xs font-semibold text-slate-900">
                  Recipe Builder — Linking Ingredients to Products
                </h2>
                <p className="text-[11px] text-slate-500">
                  Select a product size to configure ingredient quantities and live margin.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Assign to Product Size
                </label>
                <CustomDropdown
                  options={variationOptions}
                  value={selectedVariationId}
                  onChange={setSelectedVariationId}
                  placeholder="Select product variation"
                  className="w-full"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-700">
                    Linked Ingredients
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setRecipeRows((prev) => [
                        ...prev,
                        {
                          ingredient_id: ingredientOptions[0]?.value || '',
                          quantity_required: '1',
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Plus className="h-3 w-3" /> Add Ingredient
                  </button>
                </div>

                {recipeBreakdown.rows.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-400">
                    No ingredients linked to this size yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {recipeBreakdown.rows.map((row, idx) => (
                      <div key={idx} className="grid grid-cols-12 items-center gap-2">
                        <div className="col-span-6">
                          <CustomDropdown
                            options={ingredientOptions}
                            value={row.ingredient_id}
                            onChange={(val) => {
                              const next = [...recipeRows];
                              next[idx].ingredient_id = val;
                              setRecipeRows(next);
                            }}
                            className="w-full"
                          />
                        </div>
                        <input
                          type="number"
                          step="0.001"
                          min="0"
                          value={row.quantity_required}
                          onChange={(e) => {
                            const next = [...recipeRows];
                            next[idx].quantity_required = e.target.value;
                            setRecipeRows(next);
                          }}
                          className="col-span-3 h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs tabular-nums focus:border-slate-400 focus:outline-none"
                        />
                        <span className="col-span-2 text-right text-xs font-medium tabular-nums text-slate-700">
                          ${row.lineCost.toFixed(2)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setRecipeRows((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="col-span-1 flex h-7 items-center justify-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3 border-t border-slate-100 pt-3">
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                <div>
                  <p className="text-[11px] font-medium text-slate-500">Total Ingredient Cost</p>
                  <p className="text-xs text-slate-600 tabular-nums">
                    Selling Price: ${recipeBreakdown.sellingPrice.toFixed(2)} &bull;{' '}
                    <span className="font-semibold text-emerald-700">
                      Margin: {recipeBreakdown.marginPct}%
                    </span>
                  </p>
                </div>
                <p className="text-base font-bold tabular-nums text-slate-900">
                  ${recipeBreakdown.totalCost.toFixed(2)}
                </p>
              </div>

              <button
                type="button"
                disabled={savingRecipe || !selectedVariation}
                onClick={handleSaveRecipe}
                className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {savingRecipe ? 'Saving Recipe...' : 'Save Recipe'}
              </button>
            </div>
          </div>
        </div>
      )}

      <IngredientModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingIngredient(null);
        }}
        ingredient={editingIngredient}
        units={units}
        branches={branches}
        selectedBranchId={selectedBranchId}
        onSave={handleSaveIngredient}
        saving={savingIngredient}
      />
    </div>
  );
}
