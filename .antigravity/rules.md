# Restaurant POS — Project Rules & Architecture Conventions

This document defines the non-negotiable engineering, UI/UX, API, and ownership conventions for our multi-branch Restaurant POS application. Both developers (Dev A and Dev B) must follow these rules strictly to enable parallel development without merge conflicts or contract drift.

---

## 1. Tech Stack

- **Backend**: PHP 8.3+ / Laravel (REST API with Laravel Sanctum token authentication)
- **Frontend**: React (Vite), Tailwind CSS, `lucide-react` icons, `framer-motion` animations, `axios`, `react-router-dom`

---

## 2. UI / UX Design System (Linear / Notion-Inspired)

- **Theme**: **Light-mode only** for the main content workspace (`#F8FAFC` / `#FFFFFF` surfaces, subtle `1px` borders `#E2E8F0` / `border-slate-200`, crisp slate typography).
  - Exception: The persistent left navigation sidebar uses a **dark-slate** (`bg-slate-900` / `#0F172A`) shell.
- **Density & Layout**:
  - Use **compact cards** (`p-4`, `rounded-xl`, `border border-slate-200`, minimal shadow `shadow-xs` or flat) with high information density and generous whitespace between sections.
  - Prefer crisp, tabular numbers (`tabular-nums`) for all prices, quantities, margins, and totals.
- **Custom Controls**:
  - **Never use native browser `<select>` elements** for interactive filters, branch switchers, or forms. Always use custom, accessible dropdowns (with keyboard/click-outside handling and subtle `framer-motion` transitions).
  - Use subtle micro-interactions (`framer-motion` with short `120ms–180ms` ease-out transitions) for dropdowns, modals, drawers, and toasts.
- **Icons**: Use `lucide-react` exclusively with consistent stroke width (`1.75` or `2`).

---

## 3. Standardized JSON API Contract

Every Laravel API endpoint **must** return JSON in the following exact envelope:

```json
{
  "success": true,
  "data": {},
  "message": "Descriptive human-readable message"
}
```

- On validation or business errors, return appropriate HTTP status codes (`400`, `401`, `403`, `404`, `422`, `500`) with `"success": false`, `"data": null` (or validation error map), and a clear `"message"`.
- Frontend Axios client (`frontend/src/api/client.js`) expects this envelope and automatically surfaces error `message` values via the toast system.

---

## 4. Multi-Branch Isolation (`branch_id` Enforcement)

- **Every** database table (except `branches` itself) **must** include a `branch_id` foreign key (`constrained('branches')`).
  - `users.branch_id` is nullable **only** for `super_admin` accounts that operate across all branches.
- **Every** API endpoint must support `branch_id` filtering:
  - Read `branch_id` from the query string (`?branch_id=1`) or request header (`X-Branch-Id`).
  - When `branch_id` is `"all"` or omitted by a `super_admin`, return aggregated/all-branch records.
  - Non-`super_admin` users (`manager`, `cashier`, `kitchen`) must always be scoped to their assigned `user.branch_id` on the backend.
- **Frontend**: The global Branch Switcher in `BranchContext` provides `selectedBranchId` (`"all"` or numeric branch ID). All API requests automatically attach the active branch context.

---

## 5. Strict Folder & Ownership Isolation

To prevent merge conflicts during parallel development, **do not edit files outside your assigned ownership** without coordinating first.

### Dev A Ownership (`frontend/src/pages/...`)
- `frontend/src/pages/pos/` — POS Terminal, cart, checkout, receipt printing
- `frontend/src/pages/products/` — Menu items, categories, recipes/BOM
- `frontend/src/pages/inventory/` — Auto-deducted inventory, stock levels, adjustments
- `frontend/src/pages/deals/` — Combos, discounts, promotional deals

### Dev B Ownership (`frontend/src/pages/...`)
- `frontend/src/pages/dashboard/` — KPIs, branch comparisons, profit & sales charts
- `frontend/src/pages/suppliers/` — Supplier directory, purchase orders
- `frontend/src/pages/expenses/` — Operating expenses, payouts, categories
- `frontend/src/pages/staff/` — Staff management, roles, salaries/payroll
- `frontend/src/pages/settings/` — Branch settings, printer config, tax/charges, digital payment QR

### Shared Core (Coordinate Before Editing)
- `frontend/src/layouts/` — App shell (`AppLayout.jsx`, `Sidebar.jsx`, `Header.jsx`)
- `frontend/src/context/` — `BranchContext.jsx`, `AuthContext.jsx`, `ToastContext.jsx`
- `frontend/src/api/` — `client.js` Axios wrapper
- `frontend/src/components/ui/` — Shared custom dropdowns, toast container, compact cards
- `backend/database/migrations/` — Core & contract stub migrations
- `backend/app/Models/` — Shared Eloquent models

---

## 6. Database Contract Stubs

Both developers must build against the exact column names defined in the contract stub migrations:
- `orders`: `id`, `branch_id`, `order_number`, `order_type`, `subtotal`, `tax_amount`, `discount_amount`, `total_amount`, `total_cost`, `profit_margin`, `payment_method`, `received_cash`, `status`
- `ingredients`: `id`, `branch_id`, `name`, `unit_id`, `stock_qty`, `alert_threshold`, `cost_per_unit`
