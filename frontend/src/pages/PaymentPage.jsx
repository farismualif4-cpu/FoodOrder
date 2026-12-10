import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, CreditCard, ShieldCheck } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { Toast } from '../components/common/Toast';
import { PaymentStatusBadge } from '../components/payment/PaymentStatusBadge';
import { fetchOrderById } from '../services/order.service';
import { simulatePaymentRequest } from '../services/payment.service';
import { formatCurrency } from '../utils/formatters';
import { PAYMENT_METHOD_OPTIONS } from '../utils/paymentStatus';

export function PaymentPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [method, setMethod] = useState('SIMULATED_EWALLET');
  const [outcome, setOutcome] = useState('SUCCESS');
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'info' });

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetchOrderById(orderId);
      setOrder(response.data);
    } catch (err) {
      setError(err.message || 'Failed to load order for payment');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  async function handleConfirmPayment() {
    setSubmitting(true);
    try {
      const response = await simulatePaymentRequest({
        orderId,
        method,
        outcome,
      });
      navigate(`/payments/result/${response.data.id}`, { replace: true });
    } catch (err) {
      setToast({
        message: err.message || 'Unable to process simulated payment.',
        type: 'error',
      });
      setConfirming(false);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <LoadingSkeleton rows={4} />;
  }

  if (error || !order) {
    return (
      <ErrorState
        title="Payment Page Unavailable"
        message={error || 'Order not found'}
        onRetry={loadOrder}
      />
    );
  }

  const alreadyPaid = order.payment?.status === 'PAID';
  const isCancelled = order.status === 'CANCELLED';

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'info' })}
      />

      <Link
        to={`/orders/${order.id}`}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-muted hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Order Details
      </Link>

      <Card className="space-y-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-orange-100 pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary-dark">
              <CreditCard className="h-3.5 w-3.5" />
              Simulated Payment
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-navy">
              Pay for Order {order.orderNumber}
            </h1>
            <p className="mt-0.5 text-xs text-navy-muted">
              {order.restaurant?.name} · {order.items?.length || 0} item(s)
            </p>
          </div>
          <PaymentStatusBadge status={order.payment?.status} />
        </div>

        <div className="rounded-2xl bg-cream p-4 text-sm">
          <div className="flex justify-between text-navy-muted">
            <span>Subtotal</span>
            <span className="font-semibold text-navy">
              {formatCurrency(order.subtotal)}
            </span>
          </div>
          <div className="mt-1 flex justify-between text-navy-muted">
            <span>Delivery Fee</span>
            <span className="font-semibold text-navy">
              {formatCurrency(order.deliveryFee)}
            </span>
          </div>
          <div className="mt-2 flex justify-between border-t border-orange-100 pt-2 text-base font-extrabold text-navy">
            <span>Amount Due</span>
            <span className="text-primary-dark">
              {formatCurrency(order.totalAmount)}
            </span>
          </div>
        </div>

        {alreadyPaid && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <p className="font-bold">This order has already been paid.</p>
            <div className="mt-3 flex gap-2">
              <Link to={`/payments/result/${order.payment.id}`}>
                <Button>View Payment Receipt</Button>
              </Link>
            </div>
          </div>
        )}

        {!alreadyPaid && isCancelled && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            Cancelled orders cannot be paid.
          </div>
        )}

        {!alreadyPaid && !isCancelled && (
          <>
            <div className="space-y-2.5">
              <p className="text-sm font-bold text-navy">
                Select Simulated Payment Method
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {PAYMENT_METHOD_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3.5 transition-colors ${
                      method === opt.value
                        ? 'border-primary bg-primary-light/30'
                        : 'border-slate-200 bg-white hover:bg-cream'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment-method"
                      value={opt.value}
                      checked={method === opt.value}
                      onChange={() => setMethod(opt.value)}
                      className="mt-1 text-primary focus:ring-primary"
                    />
                    <div>
                      <p className="text-xs font-bold text-navy">{opt.label}</p>
                      <p className="text-[11px] text-navy-muted">{opt.description}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2 rounded-2xl border border-orange-100 bg-cream/60 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold text-navy">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Simulation Outcome (Test Mode v1)
              </p>
              <div className="flex flex-wrap gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-navy">
                  <input
                    type="radio"
                    name="sim-outcome"
                    value="SUCCESS"
                    checked={outcome === 'SUCCESS'}
                    onChange={() => setOutcome('SUCCESS')}
                  />
                  Simulate Success (PAID)
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-navy">
                  <input
                    type="radio"
                    name="sim-outcome"
                    value="FAIL"
                    checked={outcome === 'FAIL'}
                    onChange={() => setOutcome('FAIL')}
                  />
                  Simulate Failure (FAILED)
                </label>
              </div>
            </div>

            {!confirming ? (
              <Button onClick={() => setConfirming(true)} className="w-full">
                Continue to Confirmation
              </Button>
            ) : (
              <div className="space-y-3 rounded-2xl border border-orange-200 bg-cream p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-navy">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  Confirm Simulated Payment
                </div>
                <p className="text-xs text-navy-muted">
                  Total verified by backend:{' '}
                  <span className="font-bold text-primary-dark">
                    {formatCurrency(order.totalAmount)}
                  </span>
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => setConfirming(false)}
                    disabled={submitting}
                    className="flex-1"
                  >
                    Back
                  </Button>
                  <Button
                    onClick={handleConfirmPayment}
                    disabled={submitting}
                    className="flex-1"
                  >
                    {submitting ? 'Processing...' : 'Confirm & Pay'}
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
