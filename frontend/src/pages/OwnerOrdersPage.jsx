import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Eye } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { Pagination } from '../components/common/Pagination';
import { Toast } from '../components/common/Toast';
import { OrderStatusBadge } from '../components/order/OrderStatusBadge';
import {
  fetchRestaurantOrders,
  updateOrderStatus,
} from '../services/order.service';
import { formatCurrency } from '../utils/formatters';

const NEXT_PRIMARY_STATUS = {
  PENDING: { status: 'CONFIRMED', label: 'Confirm' },
  CONFIRMED: { status: 'PREPARING', label: 'Prepare' },
  PREPARING: { status: 'READY', label: 'Mark Ready' },
  READY: { status: 'DELIVERING', label: 'Deliver' },
  DELIVERING: { status: 'COMPLETED', label: 'Complete' },
};

export function OwnerOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState({ message: '', type: 'info' });

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetchRestaurantOrders({
        page,
        limit: 10,
        ...(statusFilter ? { status: statusFilter } : {}),
      });
      setOrders(response.data || []);
      setMeta(response.meta || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.message || 'Failed to load incoming restaurant orders');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function handleAdvance(orderId, nextStatus) {
    setBusyId(orderId);
    try {
      await updateOrderStatus(orderId, nextStatus);
      setToast({ message: 'Order status updated.', type: 'success' });
      await loadOrders();
    } catch (err) {
      setToast({
        message: err.message || 'Failed to update order status.',
        type: 'error',
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'info' })}
      />

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-orange-100">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary-dark">
            <ClipboardList className="h-3.5 w-3.5" />
            Order Management
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-navy">
            Incoming Restaurant Orders
          </h1>
          <p className="mt-1 text-sm text-navy-muted">
            Confirm incoming orders and update kitchen & delivery progress.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
          aria-label="Filter incoming orders"
          className="rounded-xl border border-slate-200 bg-cream/60 px-3.5 py-2 text-sm text-navy focus:border-primary focus:bg-white focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="PREPARING">Preparing</option>
          <option value="READY">Ready</option>
          <option value="DELIVERING">On Delivery</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </section>

      {loading && <LoadingSkeleton rows={3} />}

      {!loading && error && (
        <ErrorState
          title="Unable to Load Incoming Orders"
          message={error}
          onRetry={loadOrders}
        />
      )}

      {!loading && !error && orders.length === 0 && (
        <EmptyState
          title="No Incoming Orders"
          description="Orders placed at your restaurants will appear here."
        />
      )}

      {!loading && !error && orders.length > 0 && (
        <>
          <div className="space-y-4">
            {orders.map((order) => {
              const nextAction = NEXT_PRIMARY_STATUS[order.status];
              return (
                <Card
                  key={order.id}
                  className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-sm font-extrabold text-navy">
                        {order.orderNumber}
                      </span>
                      <OrderStatusBadge status={order.status} />
                    </div>
                    <p className="text-xs font-semibold text-primary-dark">
                      {order.restaurant?.name} · Customer: {order.customer?.name}
                    </p>
                    <p className="text-xs text-navy-muted">
                      {order.deliveryAddress} · {order.items?.length || 0} item(s)
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="mr-2">
                      <p className="text-xs text-navy-muted">Total</p>
                      <p className="text-base font-extrabold text-navy">
                        {formatCurrency(order.totalAmount)}
                      </p>
                    </div>

                    {nextAction && (
                      <Button
                        disabled={busyId === order.id}
                        onClick={() => handleAdvance(order.id, nextAction.status)}
                        className="px-3.5 py-2 text-xs"
                      >
                        {nextAction.label}
                      </Button>
                    )}

                    <Link to={`/orders/${order.id}`}>
                      <Button variant="secondary" className="px-3.5 py-2 text-xs">
                        <Eye className="h-3.5 w-3.5" />
                        Manage
                      </Button>
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>

          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
