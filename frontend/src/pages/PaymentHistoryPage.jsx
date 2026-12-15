import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, Eye } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { Pagination } from '../components/common/Pagination';
import { PaymentStatusBadge } from '../components/payment/PaymentStatusBadge';
import { fetchMyPayments } from '../services/payment.service';
import { formatCurrency } from '../utils/formatters';
import { formatPaymentMethod } from '../utils/paymentStatus';

export function PaymentHistoryPage() {
  const [payments, setPayments] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetchMyPayments({
        page,
        limit: 10,
        ...(statusFilter ? { status: statusFilter } : {}),
      });
      setPayments(response.data || []);
      setMeta(response.meta || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.message || 'Failed to load payment history');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-orange-100">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary-dark">
            <CreditCard className="h-3.5 w-3.5" />
            Transactions
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-navy">
            Payment History
          </h1>
          <p className="mt-1 text-sm text-navy-muted">
            Review simulated payments and transaction references for your orders.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
          aria-label="Filter payments by status"
          className="rounded-xl border border-slate-200 bg-cream/60 px-3.5 py-2 text-sm text-navy focus:border-primary focus:bg-white focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="PAID">Paid</option>
          <option value="FAILED">Failed</option>
          <option value="EXPIRED">Expired</option>
          <option value="PENDING">Pending</option>
          <option value="REFUNDED">Refunded</option>
        </select>
      </section>

      {loading && <LoadingSkeleton rows={3} />}

      {!loading && error && (
        <ErrorState
          title="Unable to Load Payment History"
          message={error}
          onRetry={loadPayments}
        />
      )}

      {!loading && !error && payments.length === 0 && (
        <EmptyState
          title="No Payments Yet"
          description="Your simulated payment records will appear here after paying for an order."
          action={
            <Link to="/orders">
              <Button>View My Orders</Button>
            </Link>
          }
        />
      )}

      {!loading && !error && payments.length > 0 && (
        <>
          <div className="space-y-3">
            {payments.map((payment) => (
              <Card
                key={payment.id}
                className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-bold text-navy">
                      {payment.transactionRef || payment.id}
                    </span>
                    <PaymentStatusBadge status={payment.status} />
                  </div>
                  <p className="text-xs font-semibold text-primary-dark">
                    Order {payment.order?.orderNumber} ·{' '}
                    {payment.order?.restaurant?.name}
                  </p>
                  <p className="text-xs text-navy-muted">
                    {formatPaymentMethod(payment.method)} ·{' '}
                    {new Date(payment.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <p className="text-base font-extrabold text-navy">
                    {formatCurrency(payment.amount)}
                  </p>
                  {(payment.status === 'FAILED' ||
                    payment.status === 'EXPIRED' ||
                    payment.status === 'PENDING') && (
                    <Link to={`/payments/checkout/${payment.orderId}`}>
                      <Button className="px-3 py-1.5 text-xs">
                        {payment.status === 'PENDING' ? 'Pay / Check' : 'Retry'}
                      </Button>
                    </Link>
                  )}
                  <Link to={`/payments/result/${payment.id}`}>
                    <Button variant="secondary" className="px-3 py-1.5 text-xs">
                      <Eye className="h-3.5 w-3.5" />
                      Receipt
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
