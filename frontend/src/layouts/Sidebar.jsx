import { NavLink } from 'react-router-dom';
import {
  Boxes,
  CreditCard,
  LayoutDashboard,
  Package,
  Receipt,
  Settings,
  Store,
  Tag,
  Users,
} from 'lucide-react';

const NAV_GROUPS = [
  {
    label: 'Operations',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/pos', label: 'POS Terminal', icon: CreditCard },
      { to: '/products', label: 'Products', icon: Package },
      { to: '/inventory', label: 'Inventory (Auto)', icon: Boxes },
      { to: '/deals', label: 'Deals', icon: Tag },
    ],
  },
  {
    label: 'Back Office',
    items: [
      { to: '/suppliers', label: 'Suppliers & Expenses', icon: Receipt },
      { to: '/staff', label: 'Staff & Salaries', icon: Users },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export default function Sidebar() {
  return (
    <aside className="flex h-screen w-60 shrink-0 flex-col border-r border-slate-800 bg-slate-900 text-slate-300 select-none">
      {/* Brand Header */}
      <div className="flex h-14 items-center gap-2.5 border-b border-slate-800/80 px-4">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-slate-900 shadow-xs">
          <Store className="h-4 w-4" strokeWidth={2} />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold tracking-tight text-white">PlateOps POS</p>
          <p className="truncate text-[11px] text-slate-400">Multi-Branch Suite</p>
        </div>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-2.5 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      className={({ isActive }) =>
                        `group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors ${
                          isActive
                            ? 'bg-slate-800 text-white shadow-2xs'
                            : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer Status */}
      <div className="border-t border-slate-800/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span className="text-xs font-medium text-slate-400">POS Sync Ready</span>
        </div>
      </div>
    </aside>
  );
}
