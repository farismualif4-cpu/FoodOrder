import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AppShell } from './components/layout/AppShell';
import { AddMenuPage } from './pages/AddMenuPage';
import { AdminCategoriesPage } from './pages/AdminCategoriesPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CartPage } from './pages/CartPage';
import { CustomerOrdersPage } from './pages/CustomerOrdersPage';
import { EditMenuPage } from './pages/EditMenuPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { MenusPage } from './pages/MenusPage';
import { OrderDetailPage } from './pages/OrderDetailPage';
import { OwnerDashboardPage } from './pages/OwnerDashboardPage';
import { OwnerOrdersPage } from './pages/OwnerOrdersPage';
import { OwnerRestaurantsPage } from './pages/OwnerRestaurantsPage';
import { PaymentHistoryPage } from './pages/PaymentHistoryPage';
import { PaymentPage } from './pages/PaymentPage';
import { PaymentResultPage } from './pages/PaymentResultPage';
import { RegisterPage } from './pages/RegisterPage';
import { RestaurantDetailPage } from './pages/RestaurantDetailPage';
import { RestaurantsPage } from './pages/RestaurantsPage';
import { UnauthorizedPage } from './pages/UnauthorizedPage';
import { ROLES } from './utils/roles';

export function AppRoutes() {
  return (
    <AppShell>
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
