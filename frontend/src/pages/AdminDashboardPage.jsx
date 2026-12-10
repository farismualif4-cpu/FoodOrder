import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CheckCircle2,
  DollarSign,
  ShieldCheck,
  ShoppingBag,
  Store,
  Users,
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { OrderStatusBadge } from '../components/order/OrderStatusBadge';
import { PaymentStatusBadge } from '../components/payment/PaymentStatusBadge';
import { fetchAdminDashboardStats } from '../services/dashboard.service';
import { formatCurrency } from '../utils/formatters';

export function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [period, setPeriod] = useState('30d');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetchAdminDashboardStats({ period });
      setStats(response.data);
    } catch (err) {
      setError(err.message || 'Failed to load platform analytics');
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const counts = stats?.counts || {
    customers: 0,
    owners: 0,
    restaurants: 0,
    totalOrders: 0,
    successfulTransactions: 0,
  };
  const revenue = stats?.revenue || { totalRevenue: 0, averageOrderValue: 0 };
  const ordersByStatus = stats?.ordersByStatus || {};
  const paymentsByStatus = stats?.paymentsByStatus || {};
  const salesByDate = stats?.salesByDate || [];

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-orange-100">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary-dark">
            <ShieldCheck className="h-3.5 w-3.5" />
            Platform Overview
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-navy">Admin Portal</h1>
          <p className="mt-1 text-sm text-navy-muted">
            Global users, restaurants, order monitoring, and verified revenue reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            aria-label="Select admin statistics period"
            className="rounded-xl border border-slate-200 bg-cream/60 px-3.5 py-2 text-sm font-medium text-navy focus:border-primary focus:bg-white focus:outline-none"
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="all">All Time</option>
          </select>

          <Link to="/admin/categories">
            <Button variant="secondary">Manage Categories</Button>
          </Link>
        </div>
      </section>

      {loading && <LoadingSkeleton rows={4} />}

      {!loading && error && (
        <ErrorState
          title="Unable to Load Admin Dashboard"
          message={error}
          onRetry={loadStats}
        />
      )}

      {!loading && !error && stats && (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Card>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-navy-muted">
                  Customers / Owners
                </span>
                <Users className="h-4 w-4 text-primary" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-navy">
                {counts.customers} / {counts.owners}
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-navy-muted">
                  Active Restaurants
                </span>
                <Store className="h-4 w-4 text-primary" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-navy">
                {counts.restaurants}
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-navy-muted">
                  Total Orders
                </span>
                <ShoppingBag className="h-4 w-4 text-primary" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-navy">
                {counts.totalOrders}
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-navy-muted">
                  Successful Transactions
                </span>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-navy">
                {counts.successfulTransactions}
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-navy-muted">
                  Verified Paid Revenue
                </span>
                <DollarSign className="h-4 w-4 text-primary" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-primary-dark">
                {formatCurrency(revenue.totalRevenue)}
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-navy-muted">
                  Avg. Paid Order Value
                </span>
                <DollarSign className="h-4 w-4 text-navy-muted" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-navy">
                {formatCurrency(revenue.averageOrderValue)}
              </p>
            </Card>
          </section>

          <Card>
            <h2 className="mb-4 text-base font-extrabold text-navy">
              Platform Revenue & Transactions
            </h2>
            {salesByDate.length === 0 ? (
              <EmptyState
                title="No Paid Transactions in Period"
                description="Successful platform payments will appear here."
              />
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={salesByDate}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#fed7aa" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(val) => formatCurrency(val)} />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#ea580c"
                      fill="#ffedd5"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <section className="grid gap-6 lg:grid-cols-2">
            <Card>
              <h2 className="mb-4 text-base font-extrabold text-navy">
                Orders by Status
              </h2>
              <div className="space-y-2.5">
                {Object.entries(ordersByStatus).map(([statusKey, count]) => (
                  <div
                    key={statusKey}
                    className="flex items-center justify-between rounded-xl bg-cream px-3 py-2"
                  >
                    <OrderStatusBadge status={statusKey} />
                    <span className="text-sm font-extrabold text-navy">{count}</span>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <h2 className="mb-4 text-base font-extrabold text-navy">
                Transactions by Status
              </h2>
              <div className="space-y-2.5">
                {Object.entries(paymentsByStatus).map(([statusKey, info]) => (
                  <div
                    key={statusKey}
                    className="flex items-center justify-between rounded-xl bg-cream px-3 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <PaymentStatusBadge status={statusKey} />
                      <span className="text-xs font-semibold text-navy-muted">
                        ({info.count})
                      </span>
                    </div>
                    <span className="text-sm font-extrabold text-navy">
                      {formatCurrency(info.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </section>
        </>
      )}
    </div>
  );
}
