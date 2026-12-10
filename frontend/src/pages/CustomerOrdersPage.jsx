import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Eye, ReceiptText } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { Pagination } from '../components/common/Pagination';
import { OrderStatusBadge } from '../components/order/OrderStatusBadge';
import { PaymentStatusBadge } from '../components/payment/PaymentStatusBadge';
import { fetchMyOrders } from '../services/order.service';
import { formatCurrency } from '../utils/formatters';

export function CustomerOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetchMyOrders({
        page,
        limit: 10,
        ...(statusFilter ? { status: statusFilter } : {}),
      });
      setOrders(response.data || []);
      setMeta(response.meta || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.message || 'Failed to load your order history');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-orange-100">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary-dark">
            <ReceiptText className="h-3.5 w-3.5" />
            Order History
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-navy">Customer Portal</h1>
          <p className="mt-1 text-sm text-navy-muted">
            Track active orders and inspect your past purchases.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            aria-label="Filter orders by status"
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

          <Link to="/menus">
            <Button>Order Food</Button>
          </Link>
        </div>
      </section>

      {loading && <LoadingSkeleton rows={3} />}

      {!loading && error && (
        <ErrorState
          title="Unable to Load Orders"
          message={error}
          onRetry={loadOrders}
        />
      )}

      {!loading && !error && orders.length === 0 && (
        <EmptyState
          title="No Orders Yet"
          description="You haven't placed any orders yet. Explore our menus to order your first meal."
          action={
            <Link to="/menus">
              <Button>Browse Menus</Button>
            </Link>
          }
        />
      )}

      {!loading && !error && orders.length > 0 && (
        <>
          <div className="space-y-4">
            {orders.map((order) => (
              <Card
                key={order.id}
                className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-sm font-extrabold text-navy">
                      {order.orderNumber}
                    </span>
                    <OrderStatusBadge status={order.status} />
                    <PaymentStatusBadge status={order.payment?.status} />
                  </div>
                  <p className="text-sm font-semibold text-primary-dark">
                    {order.restaurant?.name}
                  </p>
                  <p className="flex items-center gap-1.5 text-xs text-navy-muted">
                    <Clock className="h-3.5 w-3.5" />
                    {new Date(order.createdAt).toLocaleString()} ·{' '}
                    {order.items?.length || 0} item(s)
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-navy-muted">Total</p>
                    <p className="text-base font-extrabold text-navy">
                      {formatCurrency(order.totalAmount)}
                    </p>
                  </div>
                  {order.status !== 'CANCELLED' && order.payment?.status !== 'PAID' && (
                    <Link to={`/payments/checkout/${order.id}`}>
                      <Button className="px-3.5 py-2 text-xs">Pay Now</Button>
                    </Link>
                  )}
                  <Link to={`/orders/${order.id}`}>
                    <Button variant="secondary" className="px-3.5 py-2 text-xs">
                      <Eye className="h-3.5 w-3.5" />
                      Details
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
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
