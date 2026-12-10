import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CreditCard, MapPin, ReceiptText, Store } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { Toast } from '../components/common/Toast';
import { OrderStatusBadge } from '../components/order/OrderStatusBadge';
import { PaymentStatusBadge } from '../components/payment/PaymentStatusBadge';
import { useAuth } from '../hooks/useAuth';
import {
  cancelOrderRequest,
  fetchOrderById,
  updateOrderStatus,
} from '../services/order.service';
import { formatCurrency } from '../utils/formatters';
import { formatPaymentMethod } from '../utils/paymentStatus';
import { normalizeRole, ROLES } from '../utils/roles';

const OWNER_NEXT_ACTIONS = {
  PENDING: [
    { status: 'CONFIRMED', label: 'Confirm Order', variant: 'primary' },
    { status: 'CANCELLED', label: 'Cancel Order', variant: 'secondary' },
  ],
  CONFIRMED: [
    { status: 'PREPARING', label: 'Start Preparing', variant: 'primary' },
    { status: 'CANCELLED', label: 'Cancel Order', variant: 'secondary' },
  ],
  PREPARING: [
    { status: 'READY', label: 'Mark Ready', variant: 'primary' },
    { status: 'CANCELLED', label: 'Cancel Order', variant: 'secondary' },
  ],
  READY: [
    { status: 'DELIVERING', label: 'Out for Delivery', variant: 'primary' },
    { status: 'COMPLETED', label: 'Mark Completed', variant: 'secondary' },
  ],
  DELIVERING: [
    { status: 'COMPLETED', label: 'Mark Completed', variant: 'primary' },
  ],
};

export function OrderDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const role = normalizeRole(user?.role);

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'info' });

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetchOrderById(id);
      setOrder(response.data);
    } catch (err) {
      setError(err.message || 'Failed to load order details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  async function handleStatusChange(nextStatus) {
    setUpdating(true);
    try {
      const response = await updateOrderStatus(id, nextStatus);
      setOrder(response.data);
      setToast({ message: 'Order status updated.', type: 'success' });
    } catch (err) {
      setToast({
        message: err.message || 'Unable to update order status.',
        type: 'error',
      });
    } finally {
      setUpdating(false);
    }
  }

  async function handleCustomerCancel() {
    setUpdating(true);
    try {
      const response = await cancelOrderRequest(id);
      setOrder(response.data);
      setToast({ message: 'Order cancelled.', type: 'info' });
    } catch (err) {
      setToast({
        message: err.message || 'Unable to cancel order.',
        type: 'error',
      });
    } finally {
      setUpdating(false);
    }
  }

  if (loading) {
    return <LoadingSkeleton rows={5} />;
  }

  if (error || !order) {
    return (
      <ErrorState
        title="Order Unavailable"
        message={error || 'Order not found'}
        onRetry={loadOrder}
      />
    );
  }

  const backLink =
    role === ROLES.RESTAURANT_OWNER ? '/owner/orders' : '/orders';
  const ownerActions = OWNER_NEXT_ACTIONS[order.status] || [];
  const canManageStatus =
    role === ROLES.RESTAURANT_OWNER || role === ROLES.ADMIN;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'info' })}
      />

      <Link
        to={backLink}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-muted hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Orders
      </Link>

      <Card className="space-y-4 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-orange-100 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-navy-muted">
              <ReceiptText className="h-4 w-4 text-primary" />
              Order Details
            </div>
            <h1 className="mt-1 text-2xl font-extrabold text-navy">
              {order.orderNumber}
            </h1>
            <p className="mt-0.5 text-xs text-navy-muted">
              Placed on {new Date(order.createdAt).toLocaleString()}
            </p>
          </div>
          <OrderStatusBadge status={order.status} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-cream p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-navy-muted">
              <Store className="h-3.5 w-3.5 text-primary" />
              Restaurant
            </p>
            <p className="mt-1 text-sm font-bold text-navy">
              {order.restaurant?.name}
            </p>
            <p className="text-xs text-navy-muted">{order.restaurant?.address}</p>
          </div>

          <div className="rounded-2xl bg-cream p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-navy-muted">
              <MapPin className="h-3.5 w-3.5 text-primary" />
              Delivery Details
            </p>
            <p className="mt-1 text-sm font-bold text-navy">
              {order.customer?.name}
            </p>
            <p className="text-xs text-navy-muted">{order.deliveryAddress}</p>
            {order.notes && (
              <p className="mt-1 text-xs italic text-navy-muted">
                Note: {order.notes}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <h2 className="text-sm font-bold uppercase tracking-wide text-navy-muted">
            Ordered Items
          </h2>
          <div className="divide-y divide-orange-50 rounded-2xl border border-orange-100 bg-white">
            {order.items?.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-bold text-navy">{item.itemName}</p>
                  <p className="text-xs text-navy-muted">
                    {item.quantity} × {formatCurrency(item.unitPrice)}
                  </p>
                </div>
                <p className="font-bold text-navy">
                  {formatCurrency(item.subtotal)}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-1.5 border-t border-orange-100 pt-4 text-sm">
          <div className="flex justify-between text-navy-muted">
            <span>Subtotal</span>
            <span className="font-semibold text-navy">
              {formatCurrency(order.subtotal)}
            </span>
          </div>
          <div className="flex justify-between text-navy-muted">
            <span>Delivery Fee</span>
            <span className="font-semibold text-navy">
              {formatCurrency(order.deliveryFee)}
            </span>
          </div>
          <div className="flex justify-between pt-2 text-base font-extrabold text-navy">
            <span>Total Amount</span>
            <span className="text-primary-dark">
              {formatCurrency(order.totalAmount)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-100 bg-cream/60 p-4 text-sm">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-primary" />
              <span className="font-bold text-navy">Payment Status</span>
              <PaymentStatusBadge status={order.payment?.status} />
            </div>
            {order.payment && (
              <p className="text-xs text-navy-muted">
                {formatPaymentMethod(order.payment.method)} · Ref:{' '}
                <span className="font-mono font-semibold text-navy">
                  {order.payment.transactionRef || '-'}
                </span>
              </p>
            )}
          </div>

          {role === ROLES.CUSTOMER &&
            order.status !== 'CANCELLED' &&
            order.payment?.status !== 'PAID' && (
              <Link to={`/payments/checkout/${order.id}`}>
                <Button className="px-4 py-2 text-xs">
                  <CreditCard className="h-3.5 w-3.5" />
                  {order.payment?.status === 'FAILED' ? 'Retry Payment' : 'Pay Now'}
                </Button>
              </Link>
            )}

          {order.payment?.id && order.payment?.status === 'PAID' && (
            <Link to={`/payments/result/${order.payment.id}`}>
              <Button variant="secondary" className="px-4 py-2 text-xs">
                View Receipt
              </Button>
            </Link>
          )}
        </div>

        {role === ROLES.CUSTOMER && order.status === 'PENDING' && (
          <div className="flex justify-end border-t border-orange-100 pt-4">
            <Button
              variant="secondary"
              disabled={updating}
              onClick={handleCustomerCancel}
              className="text-red-600"
            >
              {updating ? 'Cancelling...' : 'Cancel Order'}
            </Button>
          </div>
        )}

        {canManageStatus && ownerActions.length > 0 && (
          <div className="flex flex-wrap justify-end gap-2 border-t border-orange-100 pt-4">
            {ownerActions.map((action) => (
              <Button
                key={action.status}
                variant={action.variant}
                disabled={updating}
                onClick={() => handleStatusChange(action.status)}
              >
                {action.label}
              </Button>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
