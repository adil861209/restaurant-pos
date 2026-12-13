import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Printer, QrCode, Save, Upload, X } from 'lucide-react';
import apiClient from '../../api/client';
import CustomDropdown from '../../components/ui/CustomDropdown';
import { useBranch } from '../../context/BranchContext';
import { useToast } from '../../context/ToastContext';

const PRINTER_CONNECTIONS = [
  { value: 'USB / LAN (80mm Thermal)', label: 'USB / LAN (80mm Thermal)' },
  { value: 'Bluetooth (58mm Portable)', label: 'Bluetooth (58mm Portable)' },
  { value: 'Network IP (Epson TM-T88)', label: 'Network IP (Epson TM-T88)' },
];

export default function SettingsPage() {
  const { branches, selectedBranchId, refreshBranches } = useBranch();
  const { addToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testPrintOpen, setTestPrintOpen] = useState(false);

  // Branch fields
  const [targetBranchId, setTargetBranchId] = useState('');
  const [branchName, setBranchName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [operatingHours, setOperatingHours] = useState('');
  const [branchActive, setBranchActive] = useState(true);

  // Printer fields
  const [printerConnection, setPrinterConnection] = useState('USB / LAN (80mm Thermal)');
  const [autoPrintReceipt, setAutoPrintReceipt] = useState(true);
  const [autoPrintKot, setAutoPrintKot] = useState(true);
  const [printDuplicateCash, setPrintDuplicateCash] = useState(false);
  const [headerText, setHeaderText] = useState('WELCOME TO PLATEOPS');
  const [footerText, setFooterText] = useState('Thank you for dining with us!');

  // Tax fields
  const [taxName, setTaxName] = useState('VAT / GST');
  const [taxRate, setTaxRate] = useState('8.5');
  const [taxEnabled, setTaxEnabled] = useState(true);
  const [serviceCharge, setServiceCharge] = useState('5.00');
  const [deliveryCharge, setDeliveryCharge] = useState('3.00');

  // Digital & QR fields
  const [upiEnabled, setUpiEnabled] = useState(true);
  const [cardEnabled, setCardEnabled] = useState(true);
  const [walletEnabled, setWalletEnabled] = useState(true);
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [bankRouting, setBankRouting] = useState('');
  const [merchantId, setMerchantId] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState('');

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const effectiveBranchId =
        selectedBranchId !== 'all' ? selectedBranchId : String(branches[0]?.id || '1');
      const res = await apiClient.get('/settings', {
        params: { branch_id: effectiveBranchId },
      });
      const { branch, setting } = res.data || {};
      if (branch) {
        setTargetBranchId(String(branch.id));
        setBranchName(branch.name || '');
        setAddress(branch.address || '');
        setPhone(branch.phone || '');
        setOperatingHours(branch.operating_hours || '');
        setBranchActive(branch.status === 'active');
      }
      if (setting) {
        const pc = setting.printer_config_json || {};
        setPrinterConnection(pc.connection || 'USB / LAN (80mm Thermal)');
        setAutoPrintReceipt(pc.auto_print_receipt ?? true);
        setAutoPrintKot(pc.auto_print_kot ?? true);
        setPrintDuplicateCash(pc.print_duplicate_cash ?? false);
        setHeaderText(pc.header_text || 'WELCOME TO PLATEOPS');
        setFooterText(pc.footer_text || 'Thank you for dining with us!');

        setTaxName(setting.tax_name || 'VAT / GST');
        setTaxRate(String(setting.tax_rate ?? '0'));
        setTaxEnabled(Number(setting.tax_rate ?? 0) > 0);
        setServiceCharge(String(setting.service_charge ?? '0'));
        setDeliveryCharge(String(setting.delivery_charge ?? '0'));

        const da = setting.digital_account_details_json || {};
        setUpiEnabled(da.upi_enabled ?? true);
        setCardEnabled(da.card_enabled ?? true);
        setWalletEnabled(da.wallet_enabled ?? true);
        setAccountName(da.account_name || '');
        setAccountNumber(da.account_number || '');
        setBankRouting(da.bank_routing || '');
        setMerchantId(da.merchant_id || '');
        setQrCodeUrl(setting.qr_code_url || '');
      }
    } finally {
      setLoading(false);
    }
  }, [selectedBranchId, branches]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiClient.put('/settings', {
        branch_id: Number(targetBranchId),
        branch: {
          name: branchName.trim(),
          address: address.trim(),
          phone: phone.trim(),
          operating_hours: operatingHours.trim(),
          status: branchActive ? 'active' : 'inactive',
        },
        setting: {
          tax_name: taxName.trim(),
          tax_rate: taxEnabled ? Number(taxRate || 0) : 0,
          service_charge: Number(serviceCharge || 0),
          delivery_charge: Number(deliveryCharge || 0),
          printer_config_json: {
            connection: printerConnection,
            auto_print_receipt: autoPrintReceipt,
            auto_print_kot: autoPrintKot,
            print_duplicate_cash: printDuplicateCash,
            header_text: headerText,
            footer_text: footerText,
          },
          digital_account_details_json: {
            upi_enabled: upiEnabled,
            card_enabled: cardEnabled,
            wallet_enabled: walletEnabled,
            account_name: accountName,
            account_number: accountNumber,
            bank_routing: bankRouting,
            merchant_id: merchantId,
          },
          qr_code_url: qrCodeUrl || null,
        },
      });
      addToast({ type: 'success', title: 'Settings Saved', message: 'Branch configuration updated.' });
      refreshBranches();
    } finally {
      setSaving(false);
    }
  };

  const handleQrUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('branch_id', targetBranchId);
    formData.append('qr_image', file);

    const res = await apiClient.post('/settings/qr', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    setQrCodeUrl(res.data?.qr_code_url || '');
    addToast({ type: 'success', title: 'QR Uploaded', message: 'Payment QR code saved.' });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">Settings</h1>
          <p className="text-xs text-slate-500">
            Manage branch details, 80mm thermal printer hardware, tax rules, and digital QR
            payments.
          </p>
        </div>
        <button
          type="button"
          disabled={saving || loading}
          onClick={handleSave}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
          Loading branch settings...
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Card 1: Branch Details */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="text-xs font-semibold text-slate-900">Branch Details</h2>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Branch Name
              </label>
              <input
                type="text"
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Operating Hours
                </label>
                <input
                  type="text"
                  value={operatingHours}
                  onChange={(e) => setOperatingHours(e.target.value)}
                  className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs"
                />
              </div>
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-medium text-slate-700">Branch Status</span>
              <button
                type="button"
                onClick={() => setBranchActive((v) => !v)}
                className={`inline-flex items-center gap-2 text-xs font-medium ${
                  branchActive ? 'text-emerald-700' : 'text-slate-500'
                }`}
              >
                <span
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                    branchActive ? 'bg-slate-900' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                      branchActive ? 'translate-x-4.5' : 'translate-x-1'
                    }`}
                  />
                </span>
                {branchActive ? 'Active' : 'Inactive'}
              </button>
            </div>
          </div>

          {/* Card 2: Thermal Printer Configuration */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-900">
                Thermal Printer Configuration
              </h2>
              <button
                type="button"
                onClick={() => setTestPrintOpen(true)}
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" /> Test Print
              </button>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Connection
              </label>
              <CustomDropdown
                options={PRINTER_CONNECTIONS}
                value={printerConnection}
                onChange={setPrinterConnection}
                className="w-full"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2 text-xs text-slate-700">
                <p className="text-[11px] font-semibold text-slate-800">Auto-Print</p>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={autoPrintReceipt}
                    onChange={(e) => setAutoPrintReceipt(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Receipt on Completion
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={autoPrintKot}
                    onChange={(e) => setAutoPrintKot(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Print KOT to Kitchen
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={printDuplicateCash}
                    onChange={(e) => setPrintDuplicateCash(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Duplicate on Cash
                </label>
              </div>

              <div className="space-y-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    Receipt Header
                  </label>
                  <input
                    type="text"
                    value={headerText}
                    onChange={(e) => setHeaderText(e.target.value)}
                    className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    Receipt Footer
                  </label>
                  <input
                    type="text"
                    value={footerText}
                    onChange={(e) => setFooterText(e.target.value)}
                    className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: Taxes & Surcharges */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-900">Taxes &amp; Surcharges</h2>
              <button
                type="button"
                onClick={() => setTaxEnabled((v) => !v)}
                className="inline-flex items-center gap-2 text-xs font-medium text-slate-700"
              >
                <span
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                    taxEnabled ? 'bg-slate-900' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                      taxEnabled ? 'translate-x-4.5' : 'translate-x-1'
                    }`}
                  />
                </span>
                Enable Tax
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Tax Name
                </label>
                <input
                  type="text"
                  value={taxName}
                  onChange={(e) => setTaxName(e.target.value)}
                  className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Tax Rate (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  disabled={!taxEnabled}
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                  className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs tabular-nums disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Service Charge ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={serviceCharge}
                  onChange={(e) => setServiceCharge(e.target.value)}
                  className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Delivery Charge ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={deliveryCharge}
                  onChange={(e) => setDeliveryCharge(e.target.value)}
                  className="h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Card 4: Digital Accounts & Payment QR Codes */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="text-xs font-semibold text-slate-900">
              Digital Accounts &amp; Payment QR Codes
            </h2>

            <div className="flex flex-wrap gap-4 text-xs text-slate-700">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={upiEnabled}
                  onChange={(e) => setUpiEnabled(e.target.checked)}
                />
                UPI / QR Code
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={cardEnabled}
                  onChange={(e) => setCardEnabled(e.target.checked)}
                />
                Credit/Debit Card
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={walletEnabled}
                  onChange={(e) => setWalletEnabled(e.target.checked)}
                />
                Mobile Wallet
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-12">
              <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-3 sm:col-span-5">
                {qrCodeUrl ? (
                  <img
                    src={qrCodeUrl}
                    alt="Branch QR"
                    className="mb-2 h-24 w-24 rounded border border-slate-200 bg-white object-contain p-1"
                  />
                ) : (
                  <div className="mb-2 flex h-24 w-24 items-center justify-center rounded border border-dashed border-slate-300 bg-white text-slate-500">
                    <QrCode className="h-10 w-10 text-slate-700" />
                  </div>
                )}
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50">
                  <Upload className="h-3 w-3" /> Upload QR
                  <input type="file" accept="image/*" onChange={handleQrUpload} className="hidden" />
                </label>
              </div>

              <div className="space-y-2 sm:col-span-7">
                <input
                  type="text"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="Account Name"
                  className="h-7 w-full rounded-lg border border-slate-200 px-2.5 text-xs"
                />
                <input
                  type="text"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="Account Number"
                  className="h-7 w-full rounded-lg border border-slate-200 px-2.5 text-xs"
                />
                <input
                  type="text"
                  value={bankRouting}
                  onChange={(e) => setBankRouting(e.target.value)}
                  placeholder="Bank Routing"
                  className="h-7 w-full rounded-lg border border-slate-200 px-2.5 text-xs"
                />
                <input
                  type="text"
                  value={merchantId}
                  onChange={(e) => setMerchantId(e.target.value)}
                  placeholder="Merchant ID"
                  className="h-7 w-full rounded-lg border border-slate-200 px-2.5 text-xs"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 80mm Receipt Preview Modal */}
      <AnimatePresence>
        {testPrintOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setTestPrintOpen(false)}
              className="fixed inset-0 bg-slate-900/25 backdrop-blur-[1px]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative z-10 w-72 rounded-2xl border border-slate-200 bg-white p-4 font-mono text-[11px] text-slate-800 shadow-2xl"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="font-sans text-xs font-semibold">80mm Receipt Preview</span>
                <button
                  type="button"
                  onClick={() => setTestPrintOpen(false)}
                  className="rounded p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="space-y-1.5 border border-dashed border-slate-300 bg-slate-50 p-3 text-center">
                <p className="font-bold">{headerText}</p>
                <p>{branchName}</p>
                <p className="text-[10px] text-slate-500">{address}</p>
                <div className="my-2 border-t border-dashed border-slate-300" />
                <div className="flex justify-between">
                  <span>1x Truffle Smash Burger</span>
                  <span>$11.50</span>
                </div>
                <div className="flex justify-between">
                  <span>1x Sea Salt Fries</span>
                  <span>$4.50</span>
                </div>
                <div className="my-2 border-t border-dashed border-slate-300" />
                <div className="flex justify-between">
                  <span>{taxName}</span>
                  <span>${(16 * (Number(taxRate || 0) / 100)).toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold">
                  <span>TOTAL</span>
                  <span>${(16 * (1 + Number(taxRate || 0) / 100)).toFixed(2)}</span>
                </div>
                <div className="my-2 border-t border-dashed border-slate-300" />
                <p className="text-[10px]">{footerText}</p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
