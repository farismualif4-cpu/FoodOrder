import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Lock, LogIn, Mail } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { useAuth } from '../hooks/useAuth';
import { getDashboardPathByRole, normalizeRole, ROLES } from '../utils/roles';

function isPathAllowedForRole(pathname, role) {
  if (!pathname || pathname === '/login' || pathname === '/register') {
    return false;
  }
  const normalized = normalizeRole(role);
  if (pathname.startsWith('/admin')) {
    return normalized === ROLES.ADMIN;
  }
  if (pathname.startsWith('/owner')) {
    return normalized === ROLES.RESTAURANT_OWNER || normalized === ROLES.ADMIN;
  }
  if (
    pathname === '/cart' ||
    pathname === '/orders' ||
    pathname.startsWith('/payments')
  ) {
    return normalized === ROLES.CUSTOMER;
  }
  return true;
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated, user } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const requestedFrom = location.state?.from?.pathname;

  if (isAuthenticated && user) {
    const redirectPath = isPathAllowedForRole(requestedFrom, user.role)
      ? requestedFrom
      : getDashboardPathByRole(user.role);
    return <Navigate to={redirectPath} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }

    setSubmitting(true);
    try {
      const authenticatedUser = await login({
        email: email.trim(),
        password,
      });
      const targetPath = isPathAllowedForRole(requestedFrom, authenticatedUser.role)
        ? requestedFrom
        : getDashboardPathByRole(authenticatedUser.role);
      navigate(targetPath, { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-6">
      <Card className="p-6 sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-light text-primary">
            <LogIn className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-navy">Sign In to FoodOrder</h1>
          <p className="mt-1 text-sm text-navy-muted">
            Access your customer, restaurant owner, or admin dashboard
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-sm font-semibold text-navy"
            >
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-navy-muted" />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-200 bg-cream/60 py-2.5 pl-10 pr-3.5 text-sm text-navy focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                required
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-sm font-semibold text-navy"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-navy-muted" />
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-slate-200 bg-cream/60 py-2.5 pl-10 pr-3.5 text-sm text-navy focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                required
              />
            </div>
          </div>

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? 'Signing In...' : 'Sign In'}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-navy-muted">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-semibold text-primary hover:text-primary-dark">
            Create customer account
          </Link>
        </p>
      </Card>
    </div>
  );
}
