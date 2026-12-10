import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AppShell } from './components/layout/AppShell';
import { EmptyState } from './components/common/EmptyState';
import { AddMenuPage } from './pages/AddMenuPage';
import { AdminCategoriesPage } from './pages/AdminCategoriesPage';
import { EditMenuPage } from './pages/EditMenuPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { MenusPage } from './pages/MenusPage';
import { OwnerRestaurantsPage } from './pages/OwnerRestaurantsPage';
import { RegisterPage } from './pages/RegisterPage';
import { RestaurantDetailPage } from './pages/RestaurantDetailPage';
import { RestaurantsPage } from './pages/RestaurantsPage';
import { UnauthorizedPage } from './pages/UnauthorizedPage';
import { ROLES } from './utils/roles';

function CustomerPortalPlaceholder() {
  return (
    <EmptyState
      title="Customer Portal"
      description="Browse restaurants and menus now; cart and checkout arrive in Stage 4."
    />
  );
}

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
              <CustomerPortalPlaceholder />
            </ProtectedRoute>
          }
        />

        <Route
          path="/owner"
          element={
            <ProtectedRoute allowedRoles={[ROLES.RESTAURANT_OWNER, ROLES.ADMIN]}>
              <OwnerRestaurantsPage />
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
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
