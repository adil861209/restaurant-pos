import { Link } from 'react-router-dom';
import ModuleStub from '../../components/ui/ModuleStub';

export default function SuppliersPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <Link
          to="/suppliers"
          className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white"
        >
          Suppliers
        </Link>
        <Link
          to="/expenses"
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          Expenses
        </Link>
      </div>
      <ModuleStub
        title="Suppliers"
        owner="Dev B"
        description="Vendor directory, purchase orders, and restock invoices."
        folderPath="src/pages/suppliers/"
      />
    </div>
  );
}
