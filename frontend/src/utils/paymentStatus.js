export const PAYMENT_STATUS_META = {
  PAID: {
    label: 'Paid',
    className: 'bg-emerald-100 text-emerald-800',
  },
  PENDING: {
    label: 'Pending',
    className: 'bg-amber-100 text-amber-800',
  },
  FAILED: {
    label: 'Failed',
    className: 'bg-red-100 text-red-700',
  },
  EXPIRED: {
    label: 'Expired',
    className: 'bg-amber-100 text-amber-900',
  },
  REFUNDED: {
    label: 'Refunded',
    className: 'bg-slate-200 text-slate-700',
  },
  UNPAID: {
    label: 'Unpaid',
    className: 'bg-orange-100 text-orange-800',
  },
};

export const PAYMENT_METHOD_OPTIONS = [
  {
    value: 'SIMULATED_CARD',
    label: 'Credit / Debit Card (Simulated)',
    description: 'Instant simulated card authorization',
  },
  {
    value: 'SIMULATED_EWALLET',
    label: 'E-Wallet (Simulated)',
    description: 'Instant simulated digital wallet transfer',
  },
  {
    value: 'SIMULATED_VA',
    label: 'Virtual Account (Simulated)',
    description: 'Instant simulated bank VA confirmation',
  },
  {
    value: 'CASH_ON_DELIVERY',
    label: 'Cash on Delivery (Simulated)',
    description: 'Simulated COD confirmation upon order dispatch',
  },
];

export function formatPaymentMethod(method) {
  if (method === 'MIDTRANS_QRIS') {
    return 'QRIS (Midtrans Sandbox)';
  }
  const match = PAYMENT_METHOD_OPTIONS.find((item) => item.value === method);
  return match ? match.label : method || '-';
}
