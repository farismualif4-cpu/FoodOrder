import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { AppRoutes } from '../App';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import * as authService from '../services/auth.service';
import * as cartService from '../services/cart.service';
import * as orderService from '../services/order.service';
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

describe('Stage 4 Frontend Cart, Checkout & Order Management', () => {
  beforeEach(() => {
    clearStoredToken();
    window.sessionStorage.clear();
    vi.restoreAllMocks();
  });

  test('renders cart items, updates quantity, confirms checkout, and navigates to order detail', async () => {
    window.sessionStorage.setItem('foodorder_auth_token', 'customer-jwt');
    vi.spyOn(authService, 'fetchMeRequest').mockResolvedValue({
      success: true,
      data: {
        user: {
          id: 'cust-1',
          name: 'Sari Customer',
          email: 'sari@example.com',
          role: 'CUSTOMER',
          address: 'Jl. Merdeka No. 10',
        },
      },
    });

    const initialCart = {
      id: 'cart-1',
      restaurantId: 'rest-1',
      restaurant: { id: 'rest-1', name: 'Warung Nusantara', deliveryFee: 10000 },
      items: [
        {
          id: 'ci-1',
          menuItemId: 'm-1',
          quantity: 1,
          unitPrice: 25000,
          subtotal: 25000,
          menuItem: {
            id: 'm-1',
            name: 'Nasi Goreng Spesial',
            price: 25000,
            stock: 5,
            isAvailable: true,
          },
        },
      ],
      itemCount: 1,
      subtotal: 25000,
      deliveryFee: 10000,
      totalAmount: 35000,
    };

    const updatedCart = {
      ...initialCart,
      items: [
        {
          ...initialCart.items[0],
          quantity: 2,
          subtotal: 50000,
        },
      ],
      itemCount: 2,
      subtotal: 50000,
      totalAmount: 60000,
    };

    vi.spyOn(cartService, 'fetchCart').mockResolvedValue({
      success: true,
      data: initialCart,
    });
    const updateQtySpy = vi
      .spyOn(cartService, 'updateCartItem')
      .mockResolvedValue({ success: true, data: updatedCart });

    const createdOrder = {
      id: 'ord-1',
      orderNumber: 'FO-1234-AB',
      status: 'PENDING',
      subtotal: 50000,
      deliveryFee: 10000,
      totalAmount: 60000,
      deliveryAddress: 'Jl. Merdeka No. 10',
      createdAt: new Date().toISOString(),
      restaurant: { id: 'rest-1', name: 'Warung Nusantara', address: 'Jl. A' },
      customer: { id: 'cust-1', name: 'Sari Customer' },
      items: [
        {
          id: 'oi-1',
          itemName: 'Nasi Goreng Spesial',
          unitPrice: 25000,
          quantity: 2,
          subtotal: 50000,
        },
      ],
    };

    const checkoutSpy = vi
      .spyOn(orderService, 'checkoutOrder')
      .mockResolvedValue({ success: true, data: createdOrder });
    vi.spyOn(orderService, 'fetchOrderById').mockResolvedValue({
      success: true,
      data: createdOrder,
    });

    renderAt('/cart');

    expect(await screen.findByText('Nasi Goreng Spesial')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText(/Increase Nasi Goreng Spesial/i));
    await waitFor(() => {
      expect(updateQtySpy).toHaveBeenCalledWith('ci-1', 2);
    });

    fireEvent.click(screen.getByRole('button', { name: /Review & Checkout/i }));
    expect(await screen.findByText(/Confirm Your Order/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Confirm Order/i }));

    await waitFor(() => {
      expect(checkoutSpy).toHaveBeenCalledWith({
        deliveryAddress: 'Jl. Merdeka No. 10',
      });
    });

    expect(
      await screen.findByRole('heading', { name: 'FO-1234-AB' })
    ).toBeInTheDocument();
  });

  test('renders customer order history', async () => {
    window.sessionStorage.setItem('foodorder_auth_token', 'customer-jwt');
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
    vi.spyOn(cartService, 'fetchCart').mockResolvedValue({
      success: true,
      data: { items: [], itemCount: 0, subtotal: 0, deliveryFee: 0, totalAmount: 0 },
    });
    vi.spyOn(orderService, 'fetchMyOrders').mockResolvedValue({
      success: true,
      data: [
        {
          id: 'ord-9',
          orderNumber: 'FO-HISTORY-9',
          status: 'DELIVERING',
          totalAmount: 45000,
          createdAt: new Date().toISOString(),
          restaurant: { id: 'rest-1', name: 'Sate Nusantara' },
          items: [{ id: 'i-1' }],
        },
      ],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    });

    renderAt('/orders');

    expect(await screen.findByText('FO-HISTORY-9')).toBeInTheDocument();
    expect(screen.getByText('On Delivery', { selector: 'span' })).toBeInTheDocument();
  });

  test('allows OWNER to view and update incoming restaurant order status', async () => {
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

    const fetchOrdersSpy = vi
      .spyOn(orderService, 'fetchRestaurantOrders')
      .mockResolvedValue({
        success: true,
        data: [
          {
            id: 'ord-owner-1',
            orderNumber: 'FO-OWNER-1',
            status: 'PENDING',
            totalAmount: 70000,
            deliveryAddress: 'Jl. Thamrin No. 5',
            restaurant: { id: 'rest-1', name: 'Owner Kitchen' },
            customer: { id: 'cust-1', name: 'Sari Customer' },
            items: [{ id: 'i-1' }],
          },
        ],
        meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
      });

    const updateStatusSpy = vi
      .spyOn(orderService, 'updateOrderStatus')
      .mockResolvedValue({
        success: true,
        data: { id: 'ord-owner-1', status: 'CONFIRMED' },
      });

    renderAt('/owner/orders');

    expect(await screen.findByText('FO-OWNER-1')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Confirm$/i }));

    await waitFor(() => {
      expect(updateStatusSpy).toHaveBeenCalledWith('ord-owner-1', 'CONFIRMED');
      expect(fetchOrdersSpy).toHaveBeenCalledTimes(2);
    });
  });
});
