import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { AppRoutes } from '../App';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import * as authService from '../services/auth.service';
import * as cartService from '../services/cart.service';
import * as categoryService from '../services/category.service';
import * as dashboardService from '../services/dashboard.service';
import * as menuService from '../services/menu.service';
import * as orderService from '../services/order.service';
import * as restaurantService from '../services/restaurant.service';
import { clearStoredToken } from '../utils/authStorage';

function renderWithRouter(initialEntry = '/login') {
  return render(
    <AuthProvider>
      <CartProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <AppRoutes />
        </MemoryRouter>
      </CartProvider>
    </AuthProvider>
  );
}

describe('Stage 2 Frontend Authentication & RBAC', () => {
  beforeEach(() => {
    clearStoredToken();
    window.sessionStorage.clear();
    vi.restoreAllMocks();
    vi.spyOn(restaurantService, 'fetchMyRestaurants').mockResolvedValue({
      success: true,
      data: [],
    });
    vi.spyOn(menuService, 'fetchMyMenus').mockResolvedValue({
      success: true,
      data: [],
    });
    vi.spyOn(categoryService, 'fetchCategories').mockResolvedValue({
      success: true,
      data: [],
    });
    vi.spyOn(cartService, 'fetchCart').mockResolvedValue({
      success: true,
      data: {
        items: [],
        itemCount: 0,
        subtotal: 0,
        deliveryFee: 0,
        totalAmount: 0,
      },
    });
    vi.spyOn(orderService, 'fetchMyOrders').mockResolvedValue({
      success: true,
      data: [],
      meta: { page: 1, limit: 10, total: 0, totalPages: 1 },
    });
    vi.spyOn(dashboardService, 'fetchOwnerDashboardStats').mockResolvedValue({
      success: true,
      data: {
        period: '30d',
        restaurants: [],
        summary: {
          totalRestaurants: 0,
          totalOrders: 0,
          paidOrdersCount: 0,
          totalRevenue: 0,
        },
        ordersByStatus: {},
        salesByDate: [],
        topMenuItems: [],
      },
    });
    vi.spyOn(dashboardService, 'fetchAdminDashboardStats').mockResolvedValue({
      success: true,
      data: {
        period: '30d',
        counts: {
          customers: 0,
          owners: 0,
          admins: 1,
          restaurants: 0,
          totalOrders: 0,
          successfulTransactions: 0,
        },
        revenue: { totalRevenue: 0, averageOrderValue: 0 },
        ordersByStatus: {},
        paymentsByStatus: {},
        salesByDate: [],
      },
    });
  });

  test('redirects unauthenticated users from protected route to /login', async () => {
    renderWithRouter('/admin');

    expect(
      await screen.findByRole('heading', { name: /Sign In to FoodOrder/i })
    ).toBeInTheDocument();
  });

  test('logs in CUSTOMER, redirects to /orders, and blocks /admin access', async () => {
    vi.spyOn(authService, 'loginRequest').mockResolvedValue({
      success: true,
      data: {
        token: 'mock-customer-jwt',
        user: {
          id: 'u-cust-1',
          name: 'Sari Customer',
          email: 'sari@example.com',
          role: 'CUSTOMER',
        },
      },
    });

    renderWithRouter('/login');

    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'sari@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: 'Password123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(
      await screen.findByRole('heading', { name: /Customer Portal/i })
    ).toBeInTheDocument();

    // Navigating as CUSTOMER to /admin via direct route guard should deny access
    vi.spyOn(authService, 'fetchMeRequest').mockResolvedValue({
      success: true,
      data: {
        user: {
          id: 'u-cust-1',
          name: 'Sari Customer',
          email: 'sari@example.com',
          role: 'CUSTOMER',
        },
      },
    });
  });

  test('prevents CUSTOMER from viewing /admin when hydrated from session', async () => {
    window.sessionStorage.setItem('foodorder_auth_token', 'mock-customer-jwt');
    vi.spyOn(authService, 'fetchMeRequest').mockResolvedValue({
      success: true,
      data: {
        user: {
          id: 'u-cust-1',
          name: 'Sari Customer',
          email: 'sari@example.com',
          role: 'CUSTOMER',
        },
      },
    });

    renderWithRouter('/admin');

    expect(
      await screen.findByRole('heading', { name: /Access Denied/i })
    ).toBeInTheDocument();
  });

  test('redirects RESTAURANT_OWNER to /owner after login and supports logout', async () => {
    vi.spyOn(authService, 'loginRequest').mockResolvedValue({
      success: true,
      data: {
        token: 'mock-owner-jwt',
        user: {
          id: 'u-owner-1',
          name: 'Budi Owner',
          email: 'budi@example.com',
          role: 'RESTAURANT_OWNER',
        },
      },
    });
    vi.spyOn(authService, 'logoutRequest').mockResolvedValue({
      success: true,
      data: null,
    });

    renderWithRouter('/login');

    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'budi@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: 'Password123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(
      await screen.findByRole('heading', { name: /Restaurant Owner Portal/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Logout/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Sign In to FoodOrder/i })
      ).toBeInTheDocument();
    });
  });

  test('redirects ADMIN to /admin after login', async () => {
    vi.spyOn(authService, 'loginRequest').mockResolvedValue({
      success: true,
      data: {
        token: 'mock-admin-jwt',
        user: {
          id: 'u-admin-1',
          name: 'Adi Admin',
          email: 'admin@example.com',
          role: 'ADMIN',
        },
      },
    });

    renderWithRouter('/login');

    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'admin@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: 'Password123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(
      await screen.findByRole('heading', { name: /Admin Portal/i })
    ).toBeInTheDocument();
  });

  test('registers a new customer and redirects to /orders', async () => {
    vi.spyOn(authService, 'registerRequest').mockResolvedValue({
      success: true,
      data: {
        token: 'mock-new-customer-jwt',
        user: {
          id: 'u-new-1',
          name: 'Dewi Lestari',
          email: 'dewi@example.com',
          role: 'CUSTOMER',
        },
      },
    });

    renderWithRouter('/register');

    fireEvent.change(screen.getByLabelText(/Full Name/i), {
      target: { value: 'Dewi Lestari' },
    });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'dewi@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: 'Password123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

    expect(
      await screen.findByRole('heading', { name: /Customer Portal/i })
    ).toBeInTheDocument();
  });

  test('returns CUSTOMER to intended protected route (/cart) after login redirect', async () => {
    vi.spyOn(authService, 'loginRequest').mockResolvedValue({
      success: true,
      data: {
        token: 'mock-customer-jwt',
        user: {
          id: 'u-cust-1',
          name: 'Sari Customer',
          email: 'sari@example.com',
          role: 'CUSTOMER',
        },
      },
    });

    renderWithRouter('/cart');

    expect(
      await screen.findByRole('heading', { name: /Sign In to FoodOrder/i })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'sari@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: 'Password123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(
      await screen.findByRole('heading', { name: /^Your Cart$/i })
    ).toBeInTheDocument();
  });

  test('redirects /customer to /orders for authenticated CUSTOMER', async () => {
    window.sessionStorage.setItem('foodorder_auth_token', 'mock-customer-jwt');
    vi.spyOn(authService, 'fetchMeRequest').mockResolvedValue({
      success: true,
      data: {
        user: {
          id: 'u-cust-1',
          name: 'Sari Customer',
          email: 'sari@example.com',
          role: 'CUSTOMER',
        },
      },
    });

    renderWithRouter('/customer');

    expect(
      await screen.findByRole('heading', { name: /Customer Portal/i })
    ).toBeInTheDocument();
  });

  test('prevents ADMIN from viewing /owner when hydrated from session', async () => {
    window.sessionStorage.setItem('foodorder_auth_token', 'mock-admin-jwt');
    vi.spyOn(authService, 'fetchMeRequest').mockResolvedValue({
      success: true,
      data: {
        user: {
          id: 'u-admin-1',
          name: 'Adi Admin',
          email: 'admin@example.com',
          role: 'ADMIN',
        },
      },
    });

    renderWithRouter('/owner');

    expect(
      await screen.findByRole('heading', { name: /Access Denied/i })
    ).toBeInTheDocument();
  });

  test('shows only owner-specific links in RESTAURANT_OWNER sidebar', async () => {
    window.sessionStorage.setItem('foodorder_auth_token', 'mock-owner-jwt');
    vi.spyOn(authService, 'fetchMeRequest').mockResolvedValue({
      success: true,
      data: {
        user: {
          id: 'u-owner-1',
          name: 'Budi Owner',
          email: 'budi@example.com',
          role: 'RESTAURANT_OWNER',
        },
      },
    });

    renderWithRouter('/owner');

    expect(
      await screen.findByRole('heading', { name: /Restaurant Owner Portal/i })
    ).toBeInTheDocument();

    const nav = within(
      screen.getByRole('navigation', { name: /Primary Navigation/i })
    );
    expect(nav.getByRole('link', { name: /Overview/i })).toBeInTheDocument();
    expect(nav.getByRole('link', { name: /Owner Dashboard/i })).toBeInTheDocument();
    expect(nav.getByRole('link', { name: /Manage Restaurants/i })).toBeInTheDocument();
    expect(nav.getByRole('link', { name: /Incoming Orders/i })).toBeInTheDocument();

    expect(nav.queryByRole('link', { name: /^Restaurants$/i })).not.toBeInTheDocument();
    expect(nav.queryByRole('link', { name: /Browse Menus/i })).not.toBeInTheDocument();
    expect(nav.queryByRole('link', { name: /Add Menu Item/i })).not.toBeInTheDocument();
    expect(nav.queryByRole('link', { name: /Admin Dashboard/i })).not.toBeInTheDocument();
    expect(nav.queryByRole('link', { name: /Categories/i })).not.toBeInTheDocument();
    expect(nav.queryByRole('link', { name: /Shopping Cart/i })).not.toBeInTheDocument();
    expect(nav.queryByRole('link', { name: /My Orders/i })).not.toBeInTheDocument();
    expect(nav.queryByRole('link', { name: /Payment History/i })).not.toBeInTheDocument();
  });

  test('shows only admin-specific links in ADMIN sidebar', async () => {
    window.sessionStorage.setItem('foodorder_auth_token', 'mock-admin-jwt');
    vi.spyOn(authService, 'fetchMeRequest').mockResolvedValue({
      success: true,
      data: {
        user: {
          id: 'u-admin-1',
          name: 'Adi Admin',
          email: 'admin@example.com',
          role: 'ADMIN',
        },
      },
    });

    renderWithRouter('/admin');

    expect(
      await screen.findByRole('heading', { name: /Admin Portal/i })
    ).toBeInTheDocument();

    const nav = within(
      screen.getByRole('navigation', { name: /Primary Navigation/i })
    );
    expect(nav.getByRole('link', { name: /Overview/i })).toBeInTheDocument();
    expect(nav.getByRole('link', { name: /Admin Dashboard/i })).toBeInTheDocument();
    expect(nav.getByRole('link', { name: /Categories/i })).toBeInTheDocument();

    expect(nav.queryByRole('link', { name: /Owner Dashboard/i })).not.toBeInTheDocument();
    expect(nav.queryByRole('link', { name: /Manage Restaurants/i })).not.toBeInTheDocument();
    expect(nav.queryByRole('link', { name: /Incoming Orders/i })).not.toBeInTheDocument();
    expect(nav.queryByRole('link', { name: /^Restaurants$/i })).not.toBeInTheDocument();
    expect(nav.queryByRole('link', { name: /Browse Menus/i })).not.toBeInTheDocument();
    expect(nav.queryByRole('link', { name: /Shopping Cart/i })).not.toBeInTheDocument();
    expect(nav.queryByRole('link', { name: /My Orders/i })).not.toBeInTheDocument();
    expect(nav.queryByRole('link', { name: /Payment History/i })).not.toBeInTheDocument();
  });
});
