import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { AppRoutes } from '../App';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import * as authService from '../services/auth.service';
import * as cartService from '../services/cart.service';
import * as dashboardService from '../services/dashboard.service';
import * as orderService from '../services/order.service';
import * as paymentService from '../services/payment.service';
import { clearStoredToken } from '../utils/authStorage';

function renderAt(route) {
  return render(
    <AuthProvider>
      <CartProvider>
        <MemoryRouter initialEntries={[route]}>
          <AppRoutes />
        </MemoryRouter>
      </CartProvider>
    </AuthProvider>
  );
}

describe('Stage 5 Frontend Payment Simulation & Dashboards', () => {
  beforeEach(() => {
    clearStoredToken();
    window.sessionStorage.clear();
    vi.restoreAllMocks();
    vi.spyOn(cartService, 'fetchCart').mockResolvedValue({
      success: true,
      data: { items: [], itemCount: 0, subtotal: 0, deliveryFee: 0, totalAmount: 0 },
    });
  });

  test('completes simulated payment and renders Payment Successful result page', async () => {
    window.sessionStorage.setItem('foodorder_auth_token', 'cust-jwt');
    vi.spyOn(authService, 'fetchMeRequest').mockResolvedValue({
      success: true,
      data: {
        user: {
          id: 'cust-1',
          name: 'Sari Customer',
          email: 'sari@example.com',
          role: 'CUSTOMER',
        },
      },
    });

    vi.spyOn(orderService, 'fetchOrderById').mockResolvedValue({
      success: true,
      data: {
        id: 'ord-55',
        orderNumber: 'FO-PAY-55',
        status: 'PENDING',
        subtotal: 50000,
        deliveryFee: 10000,
        totalAmount: 60000,
        restaurant: { id: 'rest-1', name: 'Warung Rasa' },
        items: [{ id: 'i-1' }],
        payment: null,
      },
    });

    const paySpy = vi.spyOn(paymentService, 'simulatePaymentRequest').mockResolvedValue({
      success: true,
      data: {
        id: 'pay-55',
        orderId: 'ord-55',
        amount: 60000,
        method: 'SIMULATED_CARD',
        status: 'PAID',
        transactionRef: 'SIM-XYZ-55',
        order: { orderNumber: 'FO-PAY-55', status: 'CONFIRMED' },
      },
    });

    vi.spyOn(paymentService, 'fetchPaymentById').mockResolvedValue({
      success: true,
      data: {
        id: 'pay-55',
        orderId: 'ord-55',
        amount: 60000,
        method: 'SIMULATED_CARD',
        status: 'PAID',
        transactionRef: 'SIM-XYZ-55',
        order: { orderNumber: 'FO-PAY-55', status: 'CONFIRMED' },
      },
    });

    renderAt('/payments/checkout/ord-55');

    expect(
      await screen.findByRole('heading', { name: /Pay for Order FO-PAY-55/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText(/Credit \/ Debit Card/i));
    fireEvent.click(screen.getByRole('button', { name: /Continue to Confirmation/i }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm & Pay/i }));

    await waitFor(() => {
      expect(paySpy).toHaveBeenCalledWith({
        orderId: 'ord-55',
        method: 'SIMULATED_CARD',
        outcome: 'SUCCESS',
      });
    });

    expect(
      await screen.findByRole('heading', { name: /Payment Successful/i })
    ).toBeInTheDocument();
    expect(screen.getByText('SIM-XYZ-55')).toBeInTheDocument();
  });

  test('renders customer payment history and order detail payment status', async () => {
    window.sessionStorage.setItem('foodorder_auth_token', 'cust-jwt');
    vi.spyOn(authService, 'fetchMeRequest').mockResolvedValue({
      success: true,
      data: {
        user: {
          id: 'cust-1',
          name: 'Sari Customer',
          email: 'sari@example.com',
          role: 'CUSTOMER',
        },
      },
    });

    vi.spyOn(paymentService, 'fetchMyPayments').mockResolvedValue({
      success: true,
      data: [
        {
          id: 'pay-1',
          orderId: 'ord-1',
          amount: 75000,
          method: 'SIMULATED_EWALLET',
          status: 'PAID',
          transactionRef: 'SIM-REF-1',
          createdAt: new Date().toISOString(),
          order: {
            orderNumber: 'FO-101',
            restaurant: { name: 'Sate House' },
          },
        },
      ],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    });

    const first = renderAt('/payments');
    expect(await screen.findByText('SIM-REF-1')).toBeInTheDocument();
    expect(screen.getByText(/Order FO-101/i)).toBeInTheDocument();
    first.unmount();

    vi.spyOn(orderService, 'fetchOrderById').mockResolvedValue({
      success: true,
      data: {
        id: 'ord-2',
        orderNumber: 'FO-UNPAID-2',
        status: 'PENDING',
        subtotal: 30000,
        deliveryFee: 5000,
        totalAmount: 35000,
        deliveryAddress: 'Jl. Melati No. 3',
        createdAt: new Date().toISOString(),
        restaurant: { id: 'rest-1', name: 'Bakmi Jaya', address: 'Jl. A' },
        customer: { id: 'cust-1', name: 'Sari Customer' },
        items: [],
        payment: null,
      },
    });

    renderAt('/orders/ord-2');
    expect(await screen.findByText('FO-UNPAID-2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pay Now/i })).toBeInTheDocument();
  });

  test('renders Owner Dashboard metrics and top menu items', async () => {
    window.sessionStorage.setItem('foodorder_auth_token', 'owner-jwt');
    vi.spyOn(authService, 'fetchMeRequest').mockResolvedValue({
      success: true,
      data: {
        user: {
          id: 'owner-1',
          name: 'Budi Owner',
          email: 'owner@example.com',
          role: 'RESTAURANT_OWNER',
        },
      },
    });

    vi.spyOn(dashboardService, 'fetchOwnerDashboardStats').mockResolvedValue({
      success: true,
      data: {
        period: '30d',
        restaurants: [{ id: 'rest-1', name: 'Owner Kitchen' }],
        summary: {
          totalRestaurants: 1,
          totalOrders: 8,
          paidOrdersCount: 6,
          totalRevenue: 450000,
        },
        ordersByStatus: {
          PENDING: 1,
          CONFIRMED: 2,
          PREPARING: 1,
          READY: 0,
          DELIVERING: 0,
          COMPLETED: 4,
          CANCELLED: 0,
        },
        salesByDate: [{ date: '2026-12-10', revenue: 450000, transactions: 6 }],
        topMenuItems: [
          {
            menuItemId: 'm-1',
            itemName: 'Nasi Goreng Spesial',
            totalQuantity: 12,
            totalRevenue: 360000,
          },
        ],
      },
    });

    renderAt('/owner');

    expect(
      await screen.findByText('Nasi Goreng Spesial')
    ).toBeInTheDocument();
    expect(screen.getByText('Paid Revenue')).toBeInTheDocument();
    expect(screen.getByText('Top Selling Menu Items (Paid Orders)')).toBeInTheDocument();
  });

  test('renders Admin Dashboard metrics and enforces ADMIN role', async () => {
    window.sessionStorage.setItem('foodorder_auth_token', 'owner-jwt');
    vi.spyOn(authService, 'fetchMeRequest').mockResolvedValue({
      success: true,
      data: {
        user: {
          id: 'owner-1',
          name: 'Budi Owner',
          email: 'owner@example.com',
          role: 'RESTAURANT_OWNER',
        },
      },
    });

    const blocked = renderAt('/admin');
    expect(
      await screen.findByRole('heading', { name: /Access Denied/i })
    ).toBeInTheDocument();
    blocked.unmount();

    vi.spyOn(authService, 'fetchMeRequest').mockResolvedValue({
      success: true,
      data: {
        user: {
          id: 'admin-1',
          name: 'Adi Admin',
          email: 'admin@example.com',
          role: 'ADMIN',
        },
      },
    });
    vi.spyOn(dashboardService, 'fetchAdminDashboardStats').mockResolvedValue({
      success: true,
      data: {
        period: '30d',
        counts: {
          customers: 25,
          owners: 5,
          admins: 1,
          restaurants: 6,
          totalOrders: 40,
          successfulTransactions: 32,
        },
        revenue: { totalRevenue: 3200000, averageOrderValue: 100000 },
        ordersByStatus: { PENDING: 4, COMPLETED: 32 },
        paymentsByStatus: {
          PAID: { count: 32, amount: 3200000 },
          FAILED: { count: 3, amount: 150000 },
        },
        salesByDate: [{ date: '2026-12-10', revenue: 3200000, transactions: 32 }],
      },
    });

    renderAt('/admin');

    expect(await screen.findByText('25 / 5')).toBeInTheDocument();
    expect(screen.getByText('Verified Paid Revenue')).toBeInTheDocument();
    expect(screen.getByText('Transactions by Status')).toBeInTheDocument();
  });

  test('generates Midtrans QRIS code, displays waiting state, and checks status to PAID', async () => {
    window.sessionStorage.setItem('foodorder_auth_token', 'cust-jwt');
    vi.spyOn(authService, 'fetchMeRequest').mockResolvedValue({
      success: true,
      data: {
        user: {
          id: 'cust-1',
          name: 'Sari Customer',
          email: 'sari@example.com',
          role: 'CUSTOMER',
        },
      },
    });

    vi.spyOn(orderService, 'fetchOrderById').mockResolvedValue({
      success: true,
      data: {
        id: 'ord-qris-1',
        orderNumber: 'FO-QRIS-1',
        status: 'PENDING',
        subtotal: 40000,
        deliveryFee: 10000,
        totalAmount: 50000,
        restaurant: { id: 'rest-1', name: 'Warung Rasa' },
        items: [{ id: 'i-1' }],
        payment: null,
      },
    });

    vi.spyOn(paymentService, 'createQrisPaymentRequest').mockResolvedValue({
      success: true,
      data: {
        id: 'pay-qris-1',
        orderId: 'ord-qris-1',
        amount: 50000,
        method: 'MIDTRANS_QRIS',
        status: 'PENDING',
        providerOrderId: 'FO-QRIS-1-QR-AB12',
        qrCodeUrl: 'https://api.sandbox.midtrans.com/v2/qris/mock/qr-code',
        expiresAt: '2026-12-15T11:30:00.000Z',
      },
    });

    vi.spyOn(paymentService, 'checkPaymentStatusRequest').mockResolvedValue({
      success: true,
      data: {
        id: 'pay-qris-1',
        orderId: 'ord-qris-1',
        amount: 50000,
        method: 'MIDTRANS_QRIS',
        status: 'PAID',
        transactionRef: 'FO-QRIS-1-QR-AB12',
        order: { orderNumber: 'FO-QRIS-1', status: 'CONFIRMED' },
      },
    });

    vi.spyOn(paymentService, 'fetchPaymentById').mockResolvedValue({
      success: true,
      data: {
        id: 'pay-qris-1',
        orderId: 'ord-qris-1',
        amount: 50000,
        method: 'MIDTRANS_QRIS',
        status: 'PAID',
        transactionRef: 'FO-QRIS-1-QR-AB12',
        order: { orderNumber: 'FO-QRIS-1', status: 'CONFIRMED' },
      },
    });

    renderAt('/payments/checkout/ord-qris-1');

    expect(
      await screen.findByRole('heading', { name: /Pay for Order FO-QRIS-1/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Generate QRIS Code/i }));

    expect(
      await screen.findByAltText(/Midtrans QRIS Code/i)
    ).toHaveAttribute('src', 'https://api.sandbox.midtrans.com/v2/qris/mock/qr-code');
    expect(screen.getByText(/Waiting for Payment/i)).toBeInTheDocument();
    expect(screen.getByText(/FO-QRIS-1-QR-AB12/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Check Payment Status/i }));

    expect(
      await screen.findByRole('heading', { name: /Payment Successful/i })
    ).toBeInTheDocument();
  });

  test('renders Payment Expired result page when QRIS payment expires', async () => {
    window.sessionStorage.setItem('foodorder_auth_token', 'cust-jwt');
    vi.spyOn(authService, 'fetchMeRequest').mockResolvedValue({
      success: true,
      data: {
        user: {
          id: 'cust-1',
          name: 'Sari Customer',
          email: 'sari@example.com',
          role: 'CUSTOMER',
        },
      },
    });

    vi.spyOn(paymentService, 'fetchPaymentById').mockResolvedValue({
      success: true,
      data: {
        id: 'pay-exp-1',
        orderId: 'ord-exp-1',
        amount: 50000,
        method: 'MIDTRANS_QRIS',
        status: 'EXPIRED',
        transactionRef: 'FO-EXP-1-QR-99',
        order: { orderNumber: 'FO-EXP-1', status: 'PENDING' },
      },
    });

    renderAt('/payments/result/pay-exp-1');

    expect(
      await screen.findByRole('heading', { name: /Payment Expired/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Retry Payment/i })).toBeInTheDocument();
  });
});
