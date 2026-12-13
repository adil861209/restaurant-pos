import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CreditCard,
  Minus,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  Utensils,
} from 'lucide-react';
import apiClient from '../../api/client';
import { useBranch } from '../../context/BranchContext';
import { useToast } from '../../context/ToastContext';
import CheckoutModal from './CheckoutModal';

const ORDER_TYPES = [
  { id: 'dine_in', label: 'Dine-In', icon: Utensils },
  { id: 'takeaway', label: 'Takeaway', icon: ShoppingBag },
  { id: 'delivery', label: 'Delivery', icon: Truck },
];

export default function PosPage() {
  const { branches, selectedBranchId } = useBranch();
  const { addToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [deals, setDeals] = useState([]);
  const [setting, setSetting] = useState(null);
  const [loading, setLoading] = useState(true);

  const [orderType, setOrderType] = useState('dine_in');
  const [tableNumber, setTableNumber] = useState('Table 12');
  const [activeCategory, setActiveCategory] = useState('all');
  const [search, setSearch] = useState('');

  // Track selected variation & quantity per product card
  const [cardVariation, setCardVariation] = useState({});
  const [cardQty, setCardQty] = useState({});
  const [cardAddons, setCardAddons] = useState({});

  // Cart state
  const [cart, setCart] = useState([]);
  const [discountAmount, setDiscountAmount] = useState('0');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadBootstrap = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/pos/bootstrap');
      const data = res.data || {};
      setCategories(data.categories || []);
      const prods = data.products || [];
      setProducts(prods);
      setDeals(data.deals || []);
      setSetting(data.setting || null);

      const initialVars = {};
      prods.forEach((p) => {
        if (p.variations?.length) {
          initialVars[p.id] = p.variations[0].id;
        }
      });
      setCardVariation(initialVars);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap, selectedBranchId]);

  const filteredProducts = useMemo(() => {
    if (activeCategory === 'deals') return [];
    return products.filter((p) => {
      if (activeCategory !== 'all' && String(p.category_id) !== String(activeCategory)) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!p.name.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [products, activeCategory, search]);

  const filteredDeals = useMemo(() => {
    if (activeCategory !== 'all' && activeCategory !== 'deals') return [];
    if (!search.trim()) return deals;
    const q = search.toLowerCase();
    return deals.filter((d) => d.name.toLowerCase().includes(q));
  }, [deals, activeCategory, search]);

  const addProductToCart = (product) => {
    const variationId = cardVariation[product.id] || product.variations?.[0]?.id;
    const variation = product.variations?.find((v) => v.id === variationId);
    if (!variation) return;

    const qty = cardQty[product.id] || 1;
    const selectedAddonIds = cardAddons[product.id] || [];
    const addons = (product.addons || []).filter((a) => selectedAddonIds.includes(a.id));
    const addonsSum = addons.reduce((s, a) => s + Number(a.price), 0);
    const unitPrice = Number(variation.selling_price) + addonsSum;
    const unitCost = Number(variation.cost_price);

    const key = `prod-${variation.id}-${addons.map((a) => a.id).sort().join(',')}`;

    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + qty } : i));
      }
      return [
        ...prev,
        {
          key,
          type: 'product',
          product_variation_id: variation.id,
          name: product.name,
          sizeName: variation.name,
          addons,
          quantity: qty,
          unitPrice,
          unitCost,
        },
      ];
    });

    setCardQty((prev) => ({ ...prev, [product.id]: 1 }));
  };

  const addDealToCart = (deal) => {
    const key = `deal-${deal.id}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [
        ...prev,
        {
          key,
          type: 'deal',
          deal_id: deal.id,
          name: deal.name,
          sizeName: 'Combo Deal',
          addons: [],
          quantity: 1,
          unitPrice: Number(deal.deal_price),
          unitCost: Number(deal.cost_total || 0),
        },
      ];
    });
  };

  const updateCartQty = (key, delta) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const totals = useMemo(() => {
    const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const totalCost = cart.reduce((sum, item) => sum + item.unitCost * item.quantity, 0);
    const discount = Math.min(subtotal, Math.max(0, Number(discountAmount || 0)));
    const taxable = Math.max(0, subtotal - discount);
    const taxRate = Number(setting?.tax_rate ?? 0);
    const tax = taxable * (taxRate / 100);
    const total = taxable + tax;
    const marginDollar = taxable - totalCost;
    const marginPct = taxable > 0 ? (marginDollar / taxable) * 100 : 0;

    return { subtotal, discount, taxRate, tax, total, marginDollar, marginPct };
  }, [cart, discountAmount, setting]);

  const handleCompleteOrder = async ({ payment_method, received_cash }) => {
    setSubmitting(true);
    try {
      const targetBranchId =
        selectedBranchId !== 'all' ? Number(selectedBranchId) : Number(branches[0]?.id || 1);

      const res = await apiClient.post('/orders', {
        branch_id: targetBranchId,
        order_type: orderType,
        table_number: orderType === 'dine_in' ? tableNumber : null,
        payment_method,
        received_cash,
        discount_amount: totals.discount,
        items: cart.map((item) => ({
          type: item.type,
          product_variation_id: item.product_variation_id || null,
          deal_id: item.deal_id || null,
          quantity: item.quantity,
          addons: item.addons.map((a) => ({ name: a.name, price: Number(a.price) })),
        })),
      });

      const deductions = res.data?.inventory_deductions || [];
      addToast({
        type: 'success',
        title: `Order ${res.data?.order?.order_number || ''} Completed`,
        message:
          deductions.length > 0
            ? `Auto-deducted ${deductions.length} ingredient(s) from stock.`
            : 'Order recorded successfully.',
      });

      setCart([]);
      setDiscountAmount('0');
      setCheckoutOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">POS Terminal</h1>
          <p className="text-xs text-slate-500">
            Select items or deals, customize sizes, and process cash or digital checkout.
          </p>
        </div>

        {/* Order Type Selector */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl border border-slate-200 bg-white p-1">
            {ORDER_TYPES.map((ot) => {
              const Icon = ot.icon;
              const active = orderType === ot.id;
              return (
                <button
                  key={ot.id}
                  type="button"
                  onClick={() => setOrderType(ot.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {ot.label}
                </button>
              );
            })}
          </div>

          {orderType === 'dine_in' && (
            <input
              type="text"
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value)}
              placeholder="Table #"
              className="h-8 w-28 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-slate-400 focus:outline-none"
            />
          )}
        </div>
      </div>

      {/* Main Grid + Right Cart */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left Catalog */}
        <div className="space-y-3 lg:col-span-8">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products by name or SKU..."
              className="h-9 w-full rounded-xl border border-slate-200 bg-white pr-3 pl-9 text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-200 pb-2">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                activeCategory === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              All Products
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(String(cat.id))}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  String(activeCategory) === String(cat.id)
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                {cat.name}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setActiveCategory('deals')}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                activeCategory === 'deals'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              Combos / Deals ({deals.length})
            </button>
          </div>

          {/* Product & Deal Cards */}
          {loading ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
              Loading POS menu...
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((product) => {
                const selectedVarId =
                  cardVariation[product.id] || product.variations?.[0]?.id;
                const activeVar = product.variations?.find((v) => v.id === selectedVarId);
                const qty = cardQty[product.id] || 1;
                const selectedAddons = cardAddons[product.id] || [];

                return (
                  <div
                    key={product.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-slate-300"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-900">
                            {product.name}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {product.category?.name || 'Menu'}
                          </p>
                        </div>
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                          <Package className="h-4 w-4" />
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold tabular-nums text-slate-900">
                          ${Number(activeVar?.selling_price || 0).toFixed(2)}
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {(product.variations || []).map((v) => (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() =>
                                setCardVariation((prev) => ({ ...prev, [product.id]: v.id }))
                              }
                              className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
                                v.id === selectedVarId
                                  ? 'bg-slate-900 text-white'
                                  : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              {v.name}
                            </button>
                          ))}
                        </div>
                      </div>

                      {product.addons?.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {product.addons.map((addon) => {
                            const active = selectedAddons.includes(addon.id);
                            return (
                              <button
                                key={addon.id}
                                type="button"
                                onClick={() =>
                                  setCardAddons((prev) => {
                                    const cur = prev[product.id] || [];
                                    return {
                                      ...prev,
                                      [product.id]: active
                                        ? cur.filter((id) => id !== addon.id)
                                        : [...cur, addon.id],
                                    };
                                  })
                                }
                                className={`rounded border px-1.5 py-0.5 text-[10px] transition-colors ${
                                  active
                                    ? 'border-slate-900 bg-slate-900 text-white'
                                    : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                                }`}
                              >
                                +{addon.name} (${Number(addon.price).toFixed(2)})
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                      <div className="flex items-center rounded-lg border border-slate-200">
                        <button
                          type="button"
                          onClick={() =>
                            setCardQty((prev) => ({
                              ...prev,
                              [product.id]: Math.max(1, (prev[product.id] || 1) - 1),
                            }))
                          }
                          className="p-1.5 text-slate-500 hover:text-slate-900"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center text-xs font-semibold tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setCardQty((prev) => ({
                              ...prev,
                              [product.id]: (prev[product.id] || 1) + 1,
                            }))
                          }
                          className="p-1.5 text-slate-500 hover:text-slate-900"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => addProductToCart(product)}
                        className="inline-flex h-7 flex-1 items-center justify-center gap-1 rounded-lg bg-slate-900 text-xs font-medium text-white hover:bg-slate-800"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add
                      </button>
                    </div>
                  </div>
                );
              })}

              {filteredDeals.map((deal) => (
                <div
                  key={`deal-${deal.id}`}
                  className="flex flex-col justify-between rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                        <Tag className="h-3 w-3" /> Deal
                      </span>
                      <span className="text-[11px] tabular-nums text-slate-400 line-through">
                        ${Number(deal.regular_total || 0).toFixed(2)}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-900">{deal.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {(deal.items || [])
                        .map((i) => `${i.quantity}x ${i.variation?.product?.name}`)
                        .join(' + ')}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-emerald-200/60 pt-2.5">
                    <span className="text-sm font-bold tabular-nums text-slate-900">
                      ${Number(deal.deal_price).toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={() => addDealToCart(deal)}
                      className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-600 px-3 text-xs font-medium text-white hover:bg-emerald-700"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Deal
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Live Cart Panel */}
        <div className="flex h-fit flex-col rounded-xl border border-slate-200 bg-white p-4 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div>
              <h2 className="text-xs font-semibold text-slate-900">
                Current Order &bull;{' '}
                <span className="capitalize">{orderType.replace('_', ' ')}</span>
              </h2>
              {orderType === 'dine_in' && tableNumber && (
                <p className="text-[11px] text-slate-500">{tableNumber}</p>
              )}
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-[11px] font-medium text-rose-600 hover:underline"
              >
                Clear
              </button>
            )}
          </div>

          {cart.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Tap items from the menu to start an order.
            </div>
          ) : (
            <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div
                  key={item.key}
                  className="flex items-start justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/60 p-2.5 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-900">
                      {item.quantity}x {item.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {item.sizeName}
                      {item.addons.length > 0
                        ? ` • +${item.addons.map((a) => a.name).join(', ')}`
                        : ''}
                    </p>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.key, -1)}
                        className="rounded border border-slate-200 bg-white p-0.5 text-slate-600 hover:text-slate-900"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-4 text-center text-[11px] font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.key, 1)}
                        className="rounded border border-slate-200 bg-white p-0.5 text-slate-600 hover:text-slate-900"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.key, -item.quantity)}
                        className="ml-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <span className="font-semibold tabular-nums text-slate-900">
                    ${(item.unitPrice * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Totals & Margin */}
          <div className="mt-4 space-y-2 border-t border-slate-200 pt-3 text-xs">
            <div className="flex items-center justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="tabular-nums">${totals.subtotal.toFixed(2)}</span>
            </div>

            <div className="flex items-center justify-between text-slate-600">
              <span>Discount ($)</span>
              <input
                type="number"
                step="0.01"
                min="0"
                value={discountAmount}
                onChange={(e) => setDiscountAmount(e.target.value)}
                className="h-6 w-20 rounded border border-slate-200 px-1.5 text-right text-xs tabular-nums"
              />
            </div>

            <div className="flex items-center justify-between text-slate-600">
              <span>
                {setting?.tax_name || 'Tax'} ({totals.taxRate.toFixed(1)}%)
              </span>
              <span className="tabular-nums">${totals.tax.toFixed(2)}</span>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-sm font-bold text-slate-900">
              <span>Total</span>
              <span className="tabular-nums">${totals.total.toFixed(2)}</span>
            </div>

            <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800">
              <span>Live Margin</span>
              <span className="tabular-nums">
                {totals.marginPct.toFixed(1)}% (${totals.marginDollar.toFixed(2)})
              </span>
            </div>

            <button
              type="button"
              disabled={cart.length === 0}
              onClick={() => setCheckoutOpen(true)}
              className="mt-2 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
            >
              <CreditCard className="h-4 w-4" />
              Proceed to Checkout
            </button>
          </div>
        </div>
      </div>

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        totalAmount={totals.total}
        setting={setting}
        submitting={submitting}
        onComplete={handleCompleteOrder}
      />
    </div>
  );
}
