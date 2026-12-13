import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { BranchProvider } from './context/BranchContext';
import { ToastProvider } from './context/ToastContext';
import AppLayout from './layouts/AppLayout';
import DashboardPage from './pages/dashboard/DashboardPage';
import DealsPage from './pages/deals/DealsPage';
import ExpensesPage from './pages/expenses/ExpensesPage';
import InventoryPage from './pages/inventory/InventoryPage';
import PosPage from './pages/pos/PosPage';
import ProductsPage from './pages/products/ProductsPage';
import SettingsPage from './pages/settings/SettingsPage';
import StaffPage from './pages/staff/StaffPage';
import SuppliersPage from './pages/suppliers/SuppliersPage';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BranchProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<AppLayout />}>
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/pos" element={<PosPage />} />
                <Route path="/products" element={<ProductsPage />} />
                <Route path="/inventory" element={<InventoryPage />} />
                <Route path="/deals" element={<DealsPage />} />
                <Route path="/suppliers" element={<SuppliersPage />} />
                <Route path="/expenses" element={<ExpensesPage />} />
                <Route path="/staff" element={<StaffPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </BranchProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
