import { PAYMENT_STATUS_META } from '../../utils/paymentStatus';

export function PaymentStatusBadge({ status }) {
  const key = status || 'UNPAID';
  const meta = PAYMENT_STATUS_META[key] || {
    label: key,
    className: 'bg-slate-100 text-slate-700',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${meta.className}`}
    >
      {meta.label}
    </span>
  );
}
