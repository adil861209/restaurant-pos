import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Banknote, CheckCircle2, CreditCard, QrCode, X } from 'lucide-react';

const PAYMENT_METHODS = [
  { id: 'cash', label: 'Cash ($)', icon: Banknote },
  { id: 'digital', label: 'Digital / QR Code', icon: QrCode },
  { id: 'card', label: 'Card', icon: CreditCard },
];

const QUICK_CASH = [10, 20, 50, 100];

export default function CheckoutModal({
  open,
  onClose,
  totalAmount,
  setting,
  submitting,
  onComplete,
}) {
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [receivedCash, setReceivedCash] = useState('');

  useEffect(() => {
    if (open) {
      setPaymentMethod('cash');
      setReceivedCash(totalAmount.toFixed(2));
    }
  }, [open, totalAmount]);

  const receivedNum = Number(receivedCash || 0);
  const changeToReturn = Math.max(0, receivedNum - totalAmount);
  const canCompleteCash = paymentMethod !== 'cash' || receivedNum >= totalAmount;

  const accountDetails = setting?.digital_account_details_json || {};

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-[1px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Checkout &amp; Payment</h2>
                <p className="text-xs text-slate-500 tabular-nums">
                  Amount Due:{' '}
                  <span className="font-semibold text-slate-900">${totalAmount.toFixed(2)}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Payment Method Tabs */}
            <div className="mb-4 grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1">
              {PAYMENT_METHODS.map((pm) => {
                const Icon = pm.icon;
                const active = paymentMethod === pm.id;
                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPaymentMethod(pm.id)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="truncate">{pm.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Cash Mode */}
            {paymentMethod === 'cash' && (
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Received Cash ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={receivedCash}
                    onChange={(e) => setReceivedCash(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-base font-semibold tabular-nums text-slate-900 focus:border-slate-400 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {QUICK_CASH.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setReceivedCash(amt.toFixed(2))}
                      className="h-8 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold tabular-nums text-slate-700 hover:bg-slate-100"
                    >
                      ${amt}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                  <span className="text-xs font-medium text-slate-600">Change to Return</span>
                  <span className="text-base font-bold tabular-nums text-emerald-700">
                    ${changeToReturn.toFixed(2)}
                  </span>
                </div>
              </div>
            )}

            {/* Digital / QR Mode */}
            {paymentMethod === 'digital' && (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                {setting?.qr_code_url ? (
                  <img
                    src={setting.qr_code_url}
                    alt="Branch Payment QR"
                    className="mx-auto h-36 w-36 rounded-lg border border-slate-200 bg-white object-contain p-2"
                  />
                ) : (
                  <div className="mx-auto flex h-36 w-36 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white text-slate-500">
                    <QrCode className="mb-1.5 h-12 w-12 text-slate-800" />
                    <span className="text-[11px] font-medium">Scan Branch QR</span>
                  </div>
                )}

                <div className="space-y-0.5 text-xs">
                  <p className="font-semibold text-slate-900">
                    {accountDetails.account_title || 'Branch Digital Account'}
                  </p>
                  <p className="text-slate-500">
                    {accountDetails.provider || 'Digital Pay'} &bull;{' '}
                    {accountDetails.merchant_id || 'POS Merchant'}
                  </p>
                </div>
              </div>
            )}

            {/* Card Mode */}
            {paymentMethod === 'card' && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-600">
                Present or tap customer card on the connected payment terminal for{' '}
                <span className="font-semibold tabular-nums text-slate-900">
                  ${totalAmount.toFixed(2)}
                </span>
                .
              </div>
            )}

            <div className="mt-5 flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-9 flex-1 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting || !canCompleteCash}
                onClick={() =>
                  onComplete({
                    payment_method: paymentMethod,
                    received_cash: paymentMethod === 'cash' ? receivedNum : totalAmount,
                  })
                }
                className="inline-flex h-9 flex-2 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                {submitting ? 'Completing...' : 'Complete Order & Print Receipt'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
