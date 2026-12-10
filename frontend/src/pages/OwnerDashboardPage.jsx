import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ClipboardList,
  DollarSign,
  ShoppingBag,
  Store,
  TrendingUp,
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { OrderStatusBadge } from '../components/order/OrderStatusBadge';
import { fetchOwnerDashboardStats } from '../services/dashboard.service';
import { formatCurrency } from '../utils/formatters';

export function OwnerDashboardPage() {
  const [stats, setStats] = useState(null);
  const [period, setPeriod] = useState('30d');
  const [restaurantId, setRestaurantId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetchOwnerDashboardStats({
        period,
        ...(restaurantId ? { restaurantId } : {}),
      });
      setStats(response.data);
    } catch (err) {
      setError(err.message || 'Failed to load owner sales statistics');
    } finally {
      setLoading(false);
    }
  }, [period, restaurantId]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const restaurants = stats?.restaurants || [];
  const summary = stats?.summary || {
    totalRestaurants: 0,
    totalOrders: 0,
    paidOrdersCount: 0,
    totalRevenue: 0,
  };
  const ordersByStatus = stats?.ordersByStatus || {};
  const salesByDate = stats?.salesByDate || [];
  const topMenuItems = stats?.topMenuItems || [];

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-orange-100">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary-dark">
            <TrendingUp className="h-3.5 w-3.5" />
            Sales & Operations
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-navy">
            Restaurant Owner Portal
          </h1>
          <p className="mt-1 text-sm text-navy-muted">
            Monitor paid revenue, order status breakdown, and best-selling menu items.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/owner/restaurants">
            <Button variant="secondary" className="text-xs">
              Manage Restaurants
            </Button>
          </Link>
          <Link to="/owner/orders">
            <Button className="text-xs">Incoming Orders</Button>
          </Link>
        </div>
      </section>

      <section className="flex flex-wrap items-center gap-3">
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          aria-label="Select owner statistics period"
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-navy focus:border-primary focus:outline-none"
        >
          <option value="7d">Last 7 Days</option>
          <option value="30d">Last 30 Days</option>
          <option value="90d">Last 90 Days</option>
          <option value="all">All Time</option>
        </select>

        <select
          value={restaurantId}
          onChange={(e) => setRestaurantId(e.target.value)}
          aria-label="Filter by restaurant"
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-navy focus:border-primary focus:outline-none"
        >
          <option value="">All My Restaurants</option>
          {restaurants.map((rest) => (
            <option key={rest.id} value={rest.id}>
              {rest.name}
            </option>
          ))}
        </select>
      </section>

      {loading && <LoadingSkeleton rows={4} />}

      {!loading && error && (
        <ErrorState
          title="Unable to Load Owner Dashboard"
          message={error}
          onRetry={loadStats}
        />
      )}

      {!loading && !error && stats && (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-navy-muted">
                  Total Orders
                </span>
                <ShoppingBag className="h-4 w-4 text-primary" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-navy">
                {summary.totalOrders}
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-navy-muted">
                  Paid Orders
                </span>
                <ClipboardList className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-navy">
                {summary.paidOrdersCount}
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-navy-muted">
                  Paid Revenue
                </span>
                <DollarSign className="h-4 w-4 text-primary" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-primary-dark">
                {formatCurrency(summary.totalRevenue)}
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-navy-muted">
                  My Restaurants
                </span>
                <Store className="h-4 w-4 text-primary" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-navy">
                {summary.totalRestaurants}
              </p>
            </Card>
          </section>

          <section className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <h2 className="mb-4 text-base font-extrabold text-navy">
                Paid Revenue Trend
              </h2>
              {salesByDate.length === 0 ? (
                <EmptyState
                  title="No Paid Sales in Period"
                  description="Completed simulated payments for your restaurants will chart here."
                />
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={salesByDate}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#fed7aa" />
                      <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(val) => formatCurrency(val)} />
                      <Bar dataKey="revenue" fill="#f97316" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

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
          </section>

          <Card>
            <h2 className="mb-4 text-base font-extrabold text-navy">
              Top Selling Menu Items (Paid Orders)
            </h2>
            {topMenuItems.length === 0 ? (
              <EmptyState
                title="No Menu Sales Yet"
                description="Once orders are paid, your best-selling dishes appear here."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-orange-100 text-xs uppercase text-navy-muted">
                      <th className="py-2.5 pr-4">Dish</th>
                      <th className="py-2.5 pr-4">Units Sold</th>
                      <th className="py-2.5 text-right">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-orange-50">
                    {topMenuItems.map((item) => (
                      <tr key={item.menuItemId || item.itemName}>
                        <td className="py-3 pr-4 font-bold text-navy">
                          {item.itemName}
                        </td>
                        <td className="py-3 pr-4 text-navy-muted">
                          {item.totalQuantity}
                        </td>
                        <td className="py-3 text-right font-extrabold text-primary-dark">
                          {formatCurrency(item.totalRevenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
