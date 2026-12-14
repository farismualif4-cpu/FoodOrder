import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  ClipboardList,
  CreditCard,
  LogIn,
  LogOut,
  Menu,
  PlusCircle,
  ReceiptText,
  ShieldCheck,
  ShoppingCart,
  Store,
  UserPlus,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { formatRoleLabel, normalizeRole, ROLES } from '../../utils/roles';
import { Button } from '../common/Button';

const portalNavItems = [
  { label: 'Overview', to: '/', icon: UtensilsCrossed, roles: null },
  { label: 'Restaurants', to: '/restaurants', icon: Store, roles: null },
  { label: 'Browse Menus', to: '/menus', icon: BookOpen, roles: null },
  {
    label: 'Shopping Cart',
    to: '/cart',
    icon: ShoppingCart,
    roles: [ROLES.CUSTOMER],
    showCartCount: true,
  },
  {
    label: 'My Orders',
    to: '/orders',
    icon: ReceiptText,
    roles: [ROLES.CUSTOMER],
  },
  {
    label: 'Payment History',
    to: '/payments',
    icon: CreditCard,
    roles: [ROLES.CUSTOMER],
  },
  {
    label: 'Owner Dashboard',
    to: '/owner',
    icon: BarChart3,
    roles: [ROLES.RESTAURANT_OWNER, ROLES.ADMIN],
  },
  {
    label: 'Manage Restaurants',
    to: '/owner/restaurants',
    icon: Store,
    roles: [ROLES.RESTAURANT_OWNER, ROLES.ADMIN],
  },
  {
    label: 'Incoming Orders',
    to: '/owner/orders',
    icon: ClipboardList,
    roles: [ROLES.RESTAURANT_OWNER, ROLES.ADMIN],
  },
  {
    label: 'Add Menu Item',
    to: '/owner/menus/new',
    icon: PlusCircle,
    roles: [ROLES.RESTAURANT_OWNER, ROLES.ADMIN],
  },
  {
    label: 'Admin Dashboard',
    to: '/admin',
    icon: ShieldCheck,
    roles: [ROLES.ADMIN],
  },
  {
    label: 'Categories',
    to: '/admin/categories',
    icon: BookOpen,
    roles: [ROLES.ADMIN],
  },
];

export function AppShell({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const { itemCount } = useCart();

  const currentRole = normalizeRole(user?.role);

  const visibleNavItems = portalNavItems.filter((item) => {
    if (!item.roles) return true;
    if (!isAuthenticated) return false;
    return item.roles.includes(currentRole);
  });

  async function handleLogout() {
    await logout();
    setSidebarOpen(false);
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-cream text-navy">
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-orange-100 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <Link to="/" className="flex items-center gap-2 font-bold text-navy">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
            <UtensilsCrossed className="h-5 w-5" />
          </span>
          <span>FoodOrder</span>
        </Link>
        <div className="flex items-center gap-2">
          {isAuthenticated && currentRole === ROLES.CUSTOMER && (
            <Link
              to="/cart"
              aria-label="Mobile Cart"
              className="relative rounded-xl p-2 text-navy hover:bg-cream-dark"
            >
              <ShoppingCart className="h-5 w-5" />
              {itemCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
                  {itemCount}
                </span>
              )}
            </Link>
          )}
          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
            aria-label="Toggle navigation"
            className="rounded-xl p-2 text-navy hover:bg-cream-dark"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl">
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-30 bg-navy/30 backdrop-blur-[1px] lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}
        {/* Responsive Sidebar */}
        <aside
          className={`${
            sidebarOpen ? 'fixed inset-y-0 left-0 z-40 block w-64 shadow-xl' : 'hidden'
          } border-r border-orange-100 bg-white lg:sticky lg:top-0 lg:block lg:h-screen lg:w-64 lg:shrink-0`}
        >
          <div className="flex h-full flex-col justify-between p-5">
            <div>
              <Link to="/" className="hidden items-center gap-2.5 lg:flex">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
                  <UtensilsCrossed className="h-5 w-5" />
                </span>
                <div>
                  <span className="block text-lg font-extrabold tracking-tight text-navy">
                    FoodOrder
                  </span>
                  <span className="block text-xs font-medium text-navy-muted">
                    Cart & Order Flow
                  </span>
                </div>
              </Link>

              <nav className="mt-6 space-y-1.5" aria-label="Primary Navigation">
                {visibleNavItems.map((item) => {
                  const Icon = item.icon;
                  const active = location.pathname === item.to;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                        active
                          ? 'bg-primary text-white shadow-sm'
                          : 'text-navy-muted hover:bg-primary-light/60 hover:text-navy'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </span>
                      {item.showCartCount && itemCount > 0 && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            active
                              ? 'bg-white text-primary-dark'
                              : 'bg-primary-light text-primary-dark'
                          }`}
                        >
                          {itemCount}
                        </span>
                      )}
                    </Link>
                  );
                })}

                {!isAuthenticated && (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                        location.pathname === '/login'
                          ? 'bg-primary text-white shadow-sm'
                          : 'text-navy-muted hover:bg-primary-light/60 hover:text-navy'
                      }`}
                    >
                      <LogIn className="h-4 w-4" />
                      <span>Sign In</span>
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                        location.pathname === '/register'
                          ? 'bg-primary text-white shadow-sm'
                          : 'text-navy-muted hover:bg-primary-light/60 hover:text-navy'
                      }`}
                    >
                      <UserPlus className="h-4 w-4" />
                      <span>Register</span>
                    </Link>
                  </>
                )}
              </nav>
            </div>

            <div className="space-y-3">
              {isAuthenticated && user ? (
                <div className="rounded-2xl border border-orange-100 bg-cream p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-bold text-navy">{user.name}</p>
                    <span className="shrink-0 rounded-full bg-primary-light px-2.5 py-0.5 text-[11px] font-bold text-primary-dark">
                      {formatRoleLabel(user.role)}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-navy-muted">{user.email}</p>
                  <Button
                    variant="secondary"
                    onClick={handleLogout}
                    className="mt-3 w-full py-2 text-xs"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Logout
                  </Button>
                </div>
              ) : (
                <div className="rounded-2xl bg-cream-dark p-4 text-xs text-navy-muted">
                  <p className="font-semibold text-navy">Theme Palette</p>
                  <p className="mt-1">Orange · White · Cream · Dark Navy</p>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
