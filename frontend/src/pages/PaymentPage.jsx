import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  QrCode,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { Toast } from '../components/common/Toast';
import { PaymentStatusBadge } from '../components/payment/PaymentStatusBadge';
import { fetchOrderById } from '../services/order.service';
import {
  checkPaymentStatusRequest,
  createQrisPaymentRequest,
  simulatePaymentRequest,
} from '../services/payment.service';
import { formatCurrency } from '../utils/formatters';
import { PAYMENT_METHOD_OPTIONS } from '../utils/paymentStatus';

export function PaymentPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [method, setMethod] = useState('MIDTRANS_QRIS');
  const [outcome, setOutcome] = useState('SUCCESS');
  const [qrisPayment, setQrisPayment] = useState(null);
  const [checkingStatus, setCheckingStatus] = useState(false);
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
      const loadedOrder = response.data;
      setOrder(loadedOrder);
      if (
        loadedOrder?.payment?.method === 'MIDTRANS_QRIS' &&
        loadedOrder?.payment?.status === 'PENDING' &&
        loadedOrder?.payment?.qrCodeUrl
      ) {
        setMethod('MIDTRANS_QRIS');
        setQrisPayment(loadedOrder.payment);
      }
    } catch (err) {
      setError(err.message || 'Failed to load order for payment');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  async function handleCreateQris() {
    setSubmitting(true);
    try {
      const response = await createQrisPaymentRequest(orderId);
      setQrisPayment(response.data);
      setToast({
        message: 'Dynamic QRIS code generated. Scan to complete payment.',
        type: 'success',
      });
    } catch (err) {
      setToast({
        message: err.message || 'Unable to generate Midtrans QRIS transaction.',
        type: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCheckQrisStatus() {
    if (!qrisPayment?.id) return;
    setCheckingStatus(true);
    try {
      const response = await checkPaymentStatusRequest(qrisPayment.id);
      const updated = response.data;
      setQrisPayment(updated);

      if (['PAID', 'FAILED', 'EXPIRED', 'REFUNDED'].includes(updated.status)) {
        navigate(`/payments/result/${updated.id}`, { replace: true });
        return;
      }

      setToast({
        message: 'Payment is still waiting for confirmation.',
        type: 'info',
      });
    } catch (err) {
      setToast({
        message: err.message || 'Failed to check QRIS payment status.',
        type: 'error',
      });
    } finally {
      setCheckingStatus(false);
    }
  }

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
              {method === 'MIDTRANS_QRIS'
                ? 'QRIS Midtrans Sandbox'
                : 'Simulated Payment'}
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
            <div className="space-y-3">
              <p className="text-sm font-bold text-navy">
                Select Payment Method
              </p>

              <label
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors ${
                  method === 'MIDTRANS_QRIS'
                    ? 'border-primary bg-primary-light/30'
                    : 'border-slate-200 bg-white hover:bg-cream'
                }`}
              >
                <input
                  type="radio"
                  name="payment-method"
                  value="MIDTRANS_QRIS"
                  checked={method === 'MIDTRANS_QRIS'}
                  onChange={() => {
                    setMethod('MIDTRANS_QRIS');
                    setConfirming(false);
                  }}
                  className="mt-1 text-primary focus:ring-primary"
                />
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <QrCode className="h-4 w-4 text-primary-dark" />
                    <p className="text-sm font-bold text-navy">
                      QRIS (Midtrans Sandbox)
                    </p>
                    <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white">
                      Dynamic QR
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-navy-muted">
                    Scan dynamic QRIS code via Midtrans Sandbox &amp; verify via webhook
                  </p>
                </div>
              </label>

              <p className="pt-1 text-xs font-semibold uppercase tracking-wide text-navy-muted">
                Alternative Test Mode (Simulated)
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

            {method === 'MIDTRANS_QRIS' ? (
              <div className="space-y-4 rounded-2xl border border-orange-200 bg-cream/70 p-5">
                {!qrisPayment ? (
                  <div className="space-y-3 text-center">
                    <p className="text-sm font-bold text-navy">
                      Pay {formatCurrency(order.totalAmount)} with Dynamic QRIS
                    </p>
                    <p className="text-xs text-navy-muted">
                      Your order stays pending until Midtrans confirms the payment.
                    </p>
                    <Button
                      onClick={handleCreateQris}
                      disabled={submitting}
                      className="w-full"
                    >
                      {submitting ? 'Generating QRIS...' : 'Generate QRIS Code'}
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4 text-center">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-navy">
                        <Clock className="h-4 w-4 text-primary" />
                        Waiting for Payment
                      </span>
                      <PaymentStatusBadge status={qrisPayment.status} />
                    </div>

                    {qrisPayment.qrCodeUrl && (
                      <div className="mx-auto inline-block rounded-2xl bg-white p-4 shadow-sm ring-1 ring-orange-100">
                        <img
                          src={qrisPayment.qrCodeUrl}
                          alt="Midtrans QRIS Code"
                          className="mx-auto h-52 w-52 object-contain"
                        />
                      </div>
                    )}

                    <div className="space-y-1.5 rounded-xl bg-white p-3.5 text-left text-xs ring-1 ring-orange-100">
                      <div className="flex justify-between">
                        <span className="text-navy-muted">Amount Due</span>
                        <span className="font-extrabold text-primary-dark">
                          {formatCurrency(qrisPayment.amount)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-navy-muted">Provider Order ID</span>
                        <span className="font-mono font-semibold text-navy">
                          {qrisPayment.providerOrderId || qrisPayment.transactionRef}
                        </span>
                      </div>
                      {qrisPayment.expiresAt && (
                        <div className="flex justify-between">
                          <span className="text-navy-muted">Expires At</span>
                          <span className="font-semibold text-navy">
                            {new Date(qrisPayment.expiresAt).toLocaleString()}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        onClick={handleCheckQrisStatus}
                        disabled={checkingStatus}
                        className="flex-1"
                      >
                        <RefreshCw
                          className={`h-4 w-4 ${checkingStatus ? 'animate-spin' : ''}`}
                        />
                        {checkingStatus ? 'Checking...' : 'Check Payment Status'}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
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
          </>
        )}
      </Card>
    </div>
  );
}
