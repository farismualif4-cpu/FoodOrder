import { ORDER_STATUS_META } from '../../utils/orderStatus';

export function OrderStatusBadge({ status }) {
  const meta = ORDER_STATUS_META[status] || {
    label: status,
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
