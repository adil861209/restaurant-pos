import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  CreditCard,
  PackagePlus,
  Plus,
  Receipt,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import apiClient from '../../api/client';
import { useBranch } from '../../context/BranchContext';

export default function DashboardPage() {
  const { selectedBranchId } = useBranch();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [trendMode, setTrendMode] = useState('both'); // 'sales' | 'expenses' | 'both'
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/dashboard');
      setData(res.data || null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard, selectedBranchId]);

  const kpis = data?.kpis || {};
  const trend = data?.sales_trend || [];
  const branchPerformance = data?.branch_performance || [];
  const recentTransactions = data?.recent_transactions || [];

  // SVG Trend Chart Geometry
  const chart = useMemo(() => {
    const w = 640;
    const h = 190;
    const padX = 28;
    const padY = 20;
    const maxVal = Math.max(
      100,
      ...trend.map((t) => Math.max(Number(t.sales || 0), Number(t.expenses || 0)))
    );

    const stepX = trend.length > 1 ? (w - padX * 2) / (trend.length - 1) : 0;
    const toPoint = (val, idx) => {
      const x = padX + idx * stepX;
      const y = h - padY - ((Number(val || 0) / maxVal) * (h - padY * 2));
      return { x, y };
    };

    const salesPts = trend.map((t, idx) => toPoint(t.sales, idx));
    const expPts = trend.map((t, idx) => toPoint(t.expenses, idx));

    const toPath = (pts) =>
      pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

    return {
      w,
      h,
      maxVal,
      salesPts,
      expPts,
      salesPath: toPath(salesPts),
      expPath: toPath(expPts),
    };
  }, [trend]);

  const maxBranchSales = Math.max(1, ...branchPerformance.map((b) => Number(b.sales || 0)));

  // Donut breakdown
  const totalSalesMix =
    Number(kpis.cash_sales || 0) +
    Number(kpis.digital_sales || 0) +
    Number(kpis.card_sales || 0);
  const cashPct = totalSalesMix > 0 ? (Number(kpis.cash_sales || 0) / totalSalesMix) * 100 : 50;
  const digitalPct =
    totalSalesMix > 0 ? (Number(kpis.digital_sales || 0) / totalSalesMix) * 100 : 30;
  const cardPct = Math.max(0, 100 - cashPct - digitalPct);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">
            Dashboard Overview
          </h1>
          <p className="text-xs text-slate-500">
            Real-time multi-branch sales, expenses, profit margin, and low-stock monitoring.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/pos"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-medium text-white hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" /> New Order
          </Link>
          <Link
            to="/expenses"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Receipt className="h-3.5 w-3.5" /> Record Expense
          </Link>
          <Link
            to="/suppliers"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <PackagePlus className="h-3.5 w-3.5" /> Add Stock
          </Link>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Gross Sales</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-slate-900">
            ${Number(kpis.gross_sales || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
          <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-500 tabular-nums">
            <span>Cash: ${Number(kpis.cash_sales || 0).toFixed(0)}</span>
            <span>Digital: ${Number(kpis.digital_sales || 0).toFixed(0)}</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Expenses</span>
            <TrendingDown className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-slate-900">
            ${Number(kpis.total_expenses || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2.5 text-[11px] text-slate-500 tabular-nums">
            <span>Suppliers: ${Number(kpis.supplier_expenses || 0).toFixed(0)}</span>
            <span>Salaries: ${Number(kpis.salary_expenses || 0).toFixed(0)}</span>
            <span>Ops: ${Number(kpis.operational_expenses || 0).toFixed(0)}</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Net Profit</span>
            <ArrowUpRight className="h-4 w-4 text-emerald-600" />
          </div>
          <p
            className={`mt-1.5 text-2xl font-bold tabular-nums ${
              Number(kpis.net_profit || 0) >= 0 ? 'text-slate-900' : 'text-rose-600'
            }`}
          >
            ${Number(kpis.net_profit || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
          <p className="mt-2 text-[11px] font-medium text-emerald-700 tabular-nums">
            Margin: {Number(kpis.profit_margin_pct || 0).toFixed(1)}%
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-rose-200 bg-rose-50/70 p-4">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-rose-900">Low Stock Alerts</span>
              <AlertTriangle className="h-4 w-4 text-rose-600" />
            </div>
            <p className="mt-1 text-xl font-bold tabular-nums text-rose-700">
              {kpis.low_stock_count ?? 0} Items Critical
            </p>
            <p className="mt-0.5 truncate text-[11px] text-rose-700/80">
              {(kpis.low_stock_items || []).map((i) => i.name).join(', ') || 'All stock healthy'}
            </p>
          </div>
          <Link
            to="/inventory"
            className="mt-2 inline-flex h-7 items-center justify-center rounded-lg bg-rose-600 text-xs font-medium text-white hover:bg-rose-700"
          >
            View Inventory
          </Link>
        </div>
      </div>

      {/* Middle Row: Trend Chart + Branch Performance */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-semibold text-slate-900">
                Sales &amp; Revenue Trend (Last 7 Days)
              </h2>
              <p className="text-[11px] text-slate-500">
                Daily gross sales vs. logged operating expenses
              </p>
            </div>
            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
              {[
                { id: 'both', label: 'Both' },
                { id: 'sales', label: 'Sales' },
                { id: 'expenses', label: 'Expenses' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setTrendMode(m.id)}
                  className={`rounded-md px-2 py-1 font-medium transition-colors ${
                    trendMode === m.id
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="flex h-48 items-center justify-center text-xs text-slate-400">
              Loading chart...
            </div>
          ) : (
            <div className="relative">
              <svg viewBox={`0 0 ${chart.w} ${chart.h}`} className="h-48 w-full overflow-visible">
                {[0.25, 0.5, 0.75, 1].map((ratio) => {
                  const y = chart.h - 20 - ratio * (chart.h - 40);
                  return (
                    <line
                      key={ratio}
                      x1={28}
                      x2={chart.w - 28}
                      y1={y}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeDasharray="3 3"
                    />
                  );
                })}

                {(trendMode === 'both' || trendMode === 'sales') && chart.salesPath && (
                  <path
                    d={chart.salesPath}
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                )}
                {(trendMode === 'both' || trendMode === 'expenses') && chart.expPath && (
                  <path
                    d={chart.expPath}
                    fill="none"
                    stroke="#94a3b8"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />
                )}

                {trend.map((t, idx) => {
                  const sp = chart.salesPts[idx];
                  if (!sp) return null;
                  return (
                    <g
                      key={t.date}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      className="cursor-pointer"
                    >
                      <circle cx={sp.x} cy={sp.y} r={4} fill="#0f172a" />
                      <text
                        x={sp.x}
                        y={chart.h - 4}
                        textAnchor="middle"
                        className="fill-slate-400 text-[10px]"
                      >
                        {t.date}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {hoveredIdx !== null && trend[hoveredIdx] && (
                <div className="mt-1 flex items-center justify-center gap-4 text-[11px] font-medium text-slate-700 tabular-nums">
                  <span>{trend[hoveredIdx].date}:</span>
                  <span>Sales ${Number(trend[hoveredIdx].sales).toFixed(2)}</span>
                  <span className="text-slate-500">
                    Expenses ${Number(trend[hoveredIdx].expenses).toFixed(2)}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Branch Performance */}
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 lg:col-span-4">
          <div>
            <h2 className="text-xs font-semibold text-slate-900">Branch Performance Summary</h2>
            <p className="text-[11px] text-slate-500">Completed order revenue by branch</p>
          </div>

          <div className="space-y-3">
            {branchPerformance.map((b) => {
              const pct = Math.max(6, Math.round((Number(b.sales) / maxBranchSales) * 100));
              return (
                <div key={b.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{b.name}</span>
                    <span className="font-semibold tabular-nums text-slate-900">
                      ${Number(b.sales).toFixed(2)}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-slate-900 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Row: Money Movement + Recent Transactions */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-5">
          <h2 className="mb-3 text-xs font-semibold text-slate-900">Money Movement Breakdown</h2>
          <div className="flex items-center gap-6">
            <div
              className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full"
              style={{
                background: `conic-gradient(#0f172a 0% ${cashPct}%, #3b82f6 ${cashPct}% ${
                  cashPct + digitalPct
                }%, #94a3b8 ${cashPct + digitalPct}% 100%)`,
              }}
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-[11px] font-bold text-slate-900">
                Mix
              </div>
            </div>

            <div className="flex-1 space-y-2 text-xs tabular-nums">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-900" /> Cash
                </span>
                <span className="font-semibold text-slate-900">
                  ${Number(kpis.cash_sales || 0).toFixed(2)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-full bg-blue-500" /> Digital
                </span>
                <span className="font-semibold text-slate-900">
                  ${Number(kpis.digital_sales || 0).toFixed(2)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-400" /> Card
                </span>
                <span className="font-semibold text-slate-900">
                  ${Number(kpis.card_sales || 0).toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-900">
              Recent Transactions / Activity Stream
            </h2>
            <Link
              to="/pos"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900"
            >
              <CreditCard className="h-3 w-3" /> Open POS
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-3 py-2">Order #</th>
                  <th className="px-3 py-2">Branch</th>
                  <th className="px-3 py-2">Type</th>
                  <th className="px-3 py-2">Method</th>
                  <th className="px-3 py-2">Amount</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-6 text-center text-slate-400">
                      No transactions yet.
                    </td>
                  </tr>
                ) : (
                  recentTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2 font-mono font-medium text-slate-900">
                        {tx.order_number}
                      </td>
                      <td className="px-3 py-2 text-slate-600">{tx.branch?.name || '—'}</td>
                      <td className="px-3 py-2 capitalize text-slate-600">
                        {tx.order_type.replace('_', ' ')}
                      </td>
                      <td className="px-3 py-2 capitalize text-slate-600">{tx.payment_method}</td>
                      <td className="px-3 py-2 font-semibold tabular-nums text-slate-900">
                        ${Number(tx.total_amount).toFixed(2)}
                      </td>
                      <td className="px-3 py-2">
                        <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 capitalize">
                          {tx.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
