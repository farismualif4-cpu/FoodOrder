import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { LoadingSkeleton } from './components/common/LoadingSkeleton';
import { AppShell } from './components/layout/AppShell';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { MenusPage } from './pages/MenusPage';
import { RegisterPage } from './pages/RegisterPage';
import { RestaurantDetailPage } from './pages/RestaurantDetailPage';
import { RestaurantsPage } from './pages/RestaurantsPage';
import { UnauthorizedPage } from './pages/UnauthorizedPage';
import { ROLES } from './utils/roles';

const AddMenuPage = lazy(() =>
  import('./pages/AddMenuPage').then((m) => ({ default: m.AddMenuPage }))
);
const AdminCategoriesPage = lazy(() =>
  import('./pages/AdminCategoriesPage').then((m) => ({
    default: m.AdminCategoriesPage,
  }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  }))
);
const CartPage = lazy(() =>
  import('./pages/CartPage').then((m) => ({ default: m.CartPage }))
);
const CustomerOrdersPage = lazy(() =>
  import('./pages/CustomerOrdersPage').then((m) => ({
    default: m.CustomerOrdersPage,
  }))
);
const EditMenuPage = lazy(() =>
  import('./pages/EditMenuPage').then((m) => ({ default: m.EditMenuPage }))
);
const OrderDetailPage = lazy(() =>
  import('./pages/OrderDetailPage').then((m) => ({
    default: m.OrderDetailPage,
  }))
);
const OwnerDashboardPage = lazy(() =>
  import('./pages/OwnerDashboardPage').then((m) => ({
    default: m.OwnerDashboardPage,
  }))
);
const OwnerOrdersPage = lazy(() =>
  import('./pages/OwnerOrdersPage').then((m) => ({
    default: m.OwnerOrdersPage,
  }))
);
const OwnerRestaurantsPage = lazy(() =>
  import('./pages/OwnerRestaurantsPage').then((m) => ({
    default: m.OwnerRestaurantsPage,
  }))
);
const PaymentHistoryPage = lazy(() =>
  import('./pages/PaymentHistoryPage').then((m) => ({
    default: m.PaymentHistoryPage,
  }))
);
const PaymentPage = lazy(() =>
  import('./pages/PaymentPage').then((m) => ({ default: m.PaymentPage }))
);
const PaymentResultPage = lazy(() =>
  import('./pages/PaymentResultPage').then((m) => ({
    default: m.PaymentResultPage,
  }))
);

export function AppRoutes() {
  return (
    <AppShell>
      <Suspense fallback={<LoadingSkeleton rows={4} />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/restaurants" element={<RestaurantsPage />} />
          <Route path="/restaurants/:id" element={<RestaurantDetailPage />} />
          <Route path="/menus" element={<MenusPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          <Route
            path="/customer"
            element={
              <ProtectedRoute allowedRoles={[ROLES.CUSTOMER, ROLES.ADMIN]}>
                <CustomerOrdersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/cart"
            element={
              <ProtectedRoute allowedRoles={[ROLES.CUSTOMER]}>
                <CartPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <ProtectedRoute allowedRoles={[ROLES.CUSTOMER]}>
                <CustomerOrdersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders/:id"
            element={
              <ProtectedRoute
                allowedRoles={[ROLES.CUSTOMER, ROLES.RESTAURANT_OWNER, ROLES.ADMIN]}
              >
                <OrderDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/payments"
            element={
              <ProtectedRoute allowedRoles={[ROLES.CUSTOMER]}>
                <PaymentHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/payments/checkout/:orderId"
            element={
              <ProtectedRoute allowedRoles={[ROLES.CUSTOMER]}>
                <PaymentPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/payments/result/:paymentId"
            element={
              <ProtectedRoute allowedRoles={[ROLES.CUSTOMER]}>
                <PaymentResultPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/owner"
            element={
              <ProtectedRoute allowedRoles={[ROLES.RESTAURANT_OWNER, ROLES.ADMIN]}>
                <OwnerDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/owner/restaurants"
            element={
              <ProtectedRoute allowedRoles={[ROLES.RESTAURANT_OWNER, ROLES.ADMIN]}>
                <OwnerRestaurantsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/owner/orders"
            element={
              <ProtectedRoute allowedRoles={[ROLES.RESTAURANT_OWNER, ROLES.ADMIN]}>
                <OwnerOrdersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/owner/menus/new"
            element={
              <ProtectedRoute allowedRoles={[ROLES.RESTAURANT_OWNER, ROLES.ADMIN]}>
                <AddMenuPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/owner/menus/:id/edit"
            element={
              <ProtectedRoute allowedRoles={[ROLES.RESTAURANT_OWNER, ROLES.ADMIN]}>
                <EditMenuPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/categories"
            element={
              <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                <AdminCategoriesPage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </Suspense>
    </AppShell>
  );
}

export function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
