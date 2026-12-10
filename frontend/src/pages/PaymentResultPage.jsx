import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { PaymentStatusBadge } from '../components/payment/PaymentStatusBadge';
import { fetchPaymentById } from '../services/payment.service';
import { formatCurrency } from '../utils/formatters';
import { formatPaymentMethod } from '../utils/paymentStatus';

export function PaymentResultPage() {
  const { paymentId } = useParams();
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPayment = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetchPaymentById(paymentId);
      setPayment(response.data);
    } catch (err) {
      setError(err.message || 'Failed to load payment details');
    } finally {
      setLoading(false);
    }
  }, [paymentId]);

  useEffect(() => {
    loadPayment();
  }, [loadPayment]);

  if (loading) {
    return <LoadingSkeleton rows={4} />;
  }

  if (error || !payment) {
    return (
      <ErrorState
        title="Payment Details Unavailable"
        message={error || 'Payment record not found'}
        onRetry={loadPayment}
      />
    );
  }

  const isPaid = payment.status === 'PAID';

  return (
    <div className="mx-auto max-w-lg py-4">
      <Card className="space-y-5 p-7 text-center">
        <div
          className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
            isPaid ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'
          }`}
        >
          {isPaid ? (
            <CheckCircle2 className="h-8 w-8" />
          ) : (
            <XCircle className="h-8 w-8" />
          )}
        </div>

        <div>
          <PaymentStatusBadge status={payment.status} />
          <h1 className="mt-2 text-2xl font-extrabold text-navy">
            {isPaid ? 'Payment Successful' : 'Payment Failed'}
          </h1>
          <p className="mt-1 text-sm text-navy-muted">
            {isPaid
              ? 'Your simulated payment has been verified and your order is confirmed.'
              : 'The simulated payment did not succeed. You can retry payment anytime.'}
          </p>
        </div>

        <div className="space-y-2 rounded-2xl bg-cream p-4 text-left text-xs sm:text-sm">
          <div className="flex justify-between">
            <span className="text-navy-muted">Order Number</span>
            <span className="font-bold text-navy">{payment.order?.orderNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-navy-muted">Transaction Ref</span>
            <span className="font-mono font-semibold text-navy">
              {payment.transactionRef || '-'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-navy-muted">Method</span>
            <span className="font-semibold text-navy">
              {formatPaymentMethod(payment.method)}
            </span>
          </div>
          <div className="flex justify-between border-t border-orange-100 pt-2">
            <span className="font-bold text-navy">Amount</span>
            <span className="font-extrabold text-primary-dark">
              {formatCurrency(payment.amount)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-2.5">
          {!isPaid && payment.orderId && (
            <Link to={`/payments/checkout/${payment.orderId}`}>
              <Button>Retry Payment</Button>
            </Link>
          )}
          {payment.orderId && (
            <Link to={`/orders/${payment.orderId}`}>
              <Button variant={isPaid ? 'primary' : 'secondary'}>
                View Order
              </Button>
            </Link>
          )}
          <Link to="/payments">
            <Button variant="secondary">Payment History</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
