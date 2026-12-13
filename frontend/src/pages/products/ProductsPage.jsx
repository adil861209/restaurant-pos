import { useCallback, useEffect, useMemo, useState } from 'react';
import { Layers, Package, Pencil, Plus, Search, Tag, Trash2 } from 'lucide-react';
import apiClient from '../../api/client';
import CustomDropdown from '../../components/ui/CustomDropdown';
import { useBranch } from '../../context/BranchContext';
import { useToast } from '../../context/ToastContext';
import ProductDrawer from './ProductDrawer';

const TABS = [
  { id: 'products', label: 'All Products' },
  { id: 'categories', label: 'Categories' },
  { id: 'variations', label: 'Sizes & Variations' },
  { id: 'addons', label: 'Add-ons & Modifiers' },
];

export default function ProductsPage() {
  const { branches, selectedBranchId } = useBranch();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [addons, setAddons] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [saving, setSaving] = useState(false);

  // Quick category & addon creation states
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newAddonName, setNewAddonName] = useState('');
  const [newAddonPrice, setNewAddonPrice] = useState('1.00');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, catRes, addonRes] = await Promise.all([
        apiClient.get('/products'),
        apiClient.get('/categories'),
        apiClient.get('/addons'),
      ]);
      setProducts(prodRes.data || []);
      setCategories(catRes.data || []);
      setAddons(addonRes.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, selectedBranchId]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (categoryFilter !== 'all' && String(p.category_id) !== String(categoryFilter)) {
        return false;
      }
      if (statusFilter === 'active' && !p.is_active) return false;
      if (statusFilter === 'inactive' && p.is_active) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.category?.name || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [products, categoryFilter, statusFilter, search]);

  const allVariations = useMemo(() => {
    return products.flatMap((p) =>
      (p.variations || []).map((v) => ({
        ...v,
        productName: p.name,
        sku: p.sku,
        categoryName: p.category?.name || '—',
      }))
    );
  }, [products]);

  const handleSaveProduct = async (payload) => {
    setSaving(true);
    try {
      if (editingProduct) {
        await apiClient.put(`/products/${editingProduct.id}`, payload);
        addToast({ type: 'success', title: 'Updated', message: 'Product updated successfully.' });
      } else {
        await apiClient.post('/products', payload);
        addToast({ type: 'success', title: 'Created', message: 'Product added to catalog.' });
      }
      setDrawerOpen(false);
      setEditingProduct(null);
      loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleToggleProduct = async (product) => {
    await apiClient.patch(`/products/${product.id}/toggle-active`);
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, is_active: !p.is_active } : p))
    );
  };

  const handleDeleteProduct = async (product) => {
    await apiClient.delete(`/products/${product.id}`);
    addToast({ type: 'info', title: 'Deleted', message: `${product.name} removed.` });
    loadData();
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    await apiClient.post('/categories', {
      name: newCategoryName.trim(),
      branch_id: selectedBranchId !== 'all' ? Number(selectedBranchId) : branches[0]?.id,
    });
    setNewCategoryName('');
    addToast({ type: 'success', title: 'Category Added', message: 'New category created.' });
    loadData();
  };

  const handleDeleteCategory = async (id) => {
    await apiClient.delete(`/categories/${id}`);
    loadData();
  };

  const handleCreateAddon = async (e) => {
    e.preventDefault();
    if (!newAddonName.trim()) return;
    await apiClient.post('/addons', {
      name: newAddonName.trim(),
      price: Number(newAddonPrice || 0),
      branch_id: selectedBranchId !== 'all' ? Number(selectedBranchId) : branches[0]?.id,
    });
    setNewAddonName('');
    setNewAddonPrice('1.00');
    addToast({ type: 'success', title: 'Add-on Created', message: 'Modifier added.' });
    loadData();
  };

  const handleDeleteAddon = async (id) => {
    await apiClient.delete(`/addons/${id}`);
    loadData();
  };

  const categoryFilterOptions = [
    { value: 'all', label: 'All Categories' },
    ...categories.map((c) => ({ value: String(c.id), label: c.name })),
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">
            Products &amp; Catalog
          </h1>
          <p className="text-xs text-slate-500">
            Manage menu items, sizes, variations, and add-ons across branches.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingProduct(null);
            setDrawerOpen(true);
          }}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-medium text-white shadow-2xs transition-colors hover:bg-slate-800"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Product
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-slate-200">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const count =
            tab.id === 'products'
              ? products.length
              : tab.id === 'categories'
              ? categories.length
              : tab.id === 'variations'
              ? allVariations.length
              : addons.length;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
                isActive
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.label}{' '}
              <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] tabular-nums text-slate-600">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: All Products */}
      {activeTab === 'products' && (
        <div className="space-y-3">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by product name, SKU or category..."
                className="h-8 w-full rounded-lg border border-slate-200 pr-3 pl-8 text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
              />
            </div>

            <CustomDropdown
              options={categoryFilterOptions}
              value={categoryFilter}
              onChange={setCategoryFilter}
              className="w-44"
            />

            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              {['all', 'active', 'inactive'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                    statusFilter === st
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Products Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Product</th>
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5">Sizes &amp; Variations</th>
                    <th className="px-4 py-2.5">Add-ons</th>
                    <th className="px-4 py-2.5">Price Range</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                        Loading catalog...
                      </td>
                    </tr>
                  ) : filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                        No products match the current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((product) => {
                      const prices = (product.variations || []).map((v) => Number(v.selling_price));
                      const minP = prices.length ? Math.min(...prices) : 0;
                      const maxP = prices.length ? Math.max(...prices) : 0;
                      return (
                        <tr key={product.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500">
                                <Package className="h-4 w-4" />
                              </div>
                              <div>
                                <p className="font-semibold text-slate-900">{product.name}</p>
                                <p className="font-mono text-[10px] text-slate-400">
                                  SKU: {product.sku}
                                  {product.branch?.name ? ` • ${product.branch.name}` : ''}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {product.category?.name || '—'}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1">
                              {(product.variations || []).map((v) => (
                                <span
                                  key={v.id}
                                  className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] text-slate-700 tabular-nums"
                                >
                                  {v.name} (${Number(v.selling_price).toFixed(2)})
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {product.addons?.length ? (
                              <span className="text-[11px] text-slate-600">
                                {product.addons.map((a) => a.name).join(', ')}
                              </span>
                            ) : (
                              <span className="text-slate-400">None</span>
                            )}
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-900 tabular-nums">
                            {minP === maxP
                              ? `$${minP.toFixed(2)}`
                              : `$${minP.toFixed(2)} – $${maxP.toFixed(2)}`}
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => handleToggleProduct(product)}
                              aria-label="Toggle active status"
                              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                                product.is_active ? 'bg-slate-900' : 'bg-slate-300'
                              }`}
                            >
                              <span
                                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                                  product.is_active ? 'translate-x-4.5' : 'translate-x-1'
                                }`}
                              />
                            </button>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingProduct(product);
                                  setDrawerOpen(true);
                                }}
                                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(product)}
                                className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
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
        </div>
      )}

      {/* Tab 2: Categories */}
      {activeTab === 'categories' && (
        <div className="grid gap-4 lg:grid-cols-3">
          <form
            onSubmit={handleCreateCategory}
            className="h-fit space-y-3 rounded-xl border border-slate-200 bg-white p-4"
          >
            <h3 className="text-xs font-semibold text-slate-900">Add Category</h3>
            <input
              type="text"
              required
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="e.g., Appetizers"
              className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs focus:border-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 text-xs font-medium text-white hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" /> Save Category
            </button>
          </form>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-2">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-2.5">Category</th>
                  <th className="px-4 py-2.5">Products</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-medium text-slate-900">
                      <span className="inline-flex items-center gap-2">
                        <Layers className="h-3.5 w-3.5 text-slate-400" />
                        {cat.name}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 tabular-nums text-slate-600">
                      {cat.products_count ?? 0}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat.id)}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Sizes & Variations */}
      {activeTab === 'variations' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-2.5">Product</th>
                <th className="px-4 py-2.5">Category</th>
                <th className="px-4 py-2.5">Size / Variation</th>
                <th className="px-4 py-2.5">Cost Price</th>
                <th className="px-4 py-2.5">Selling Price</th>
                <th className="px-4 py-2.5">Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allVariations.map((v) => {
                const cost = Number(v.cost_price || 0);
                const sell = Number(v.selling_price || 0);
                const margin = sell > 0 ? (((sell - cost) / sell) * 100).toFixed(1) : '0.0';
                return (
                  <tr key={v.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-medium text-slate-900">{v.productName}</td>
                    <td className="px-4 py-2.5 text-slate-500">{v.categoryName}</td>
                    <td className="px-4 py-2.5">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-800">
                        {v.name}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 tabular-nums text-slate-600">${cost.toFixed(2)}</td>
                    <td className="px-4 py-2.5 font-semibold tabular-nums text-slate-900">
                      ${sell.toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums text-emerald-700">{margin}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 4: Add-ons & Modifiers */}
      {activeTab === 'addons' && (
        <div className="grid gap-4 lg:grid-cols-3">
          <form
            onSubmit={handleCreateAddon}
            className="h-fit space-y-3 rounded-xl border border-slate-200 bg-white p-4"
          >
            <h3 className="text-xs font-semibold text-slate-900">Add Global / Branch Modifier</h3>
            <input
              type="text"
              required
              value={newAddonName}
              onChange={(e) => setNewAddonName(e.target.value)}
              placeholder="e.g., Truffle Aioli"
              className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs focus:border-slate-400 focus:outline-none"
            />
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={newAddonPrice}
              onChange={(e) => setNewAddonPrice(e.target.value)}
              placeholder="Price ($)"
              className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs tabular-nums focus:border-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 text-xs font-medium text-white hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" /> Save Add-on
            </button>
          </form>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-2">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-2.5">Add-on Name</th>
                  <th className="px-4 py-2.5">Linked Product</th>
                  <th className="px-4 py-2.5">Price</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {addons.map((addon) => (
                  <tr key={addon.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-medium text-slate-900">
                      <span className="inline-flex items-center gap-2">
                        <Tag className="h-3.5 w-3.5 text-slate-400" />
                        {addon.name}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-500">
                      {addon.product?.name || 'All Items'}
                    </td>
                    <td className="px-4 py-2.5 font-medium tabular-nums text-slate-900">
                      +${Number(addon.price).toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteAddon(addon.id)}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ProductDrawer
        open={drawerOpen}
        onClose={() => {
          setDrawerOpen(false);
          setEditingProduct(null);
        }}
        product={editingProduct}
        categories={categories}
        branches={branches}
        selectedBranchId={selectedBranchId}
        onSave={handleSaveProduct}
        saving={saving}
      />
    </div>
  );
}
