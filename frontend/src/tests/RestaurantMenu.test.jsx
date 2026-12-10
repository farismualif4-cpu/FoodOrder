import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { AppRoutes } from '../App';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import * as authService from '../services/auth.service';
import * as cartService from '../services/cart.service';
import * as categoryService from '../services/category.service';
import * as menuService from '../services/menu.service';
import * as restaurantService from '../services/restaurant.service';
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

describe('Stage 3 Frontend Restaurant & Menu Management', () => {
  beforeEach(() => {
    clearStoredToken();
    window.sessionStorage.clear();
    vi.restoreAllMocks();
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
  });

  test('renders loading skeleton, error state, and restaurant listing', async () => {
    let resolveFirst;
    const pendingPromise = new Promise((resolve) => {
      resolveFirst = resolve;
    });

    const spy = vi
      .spyOn(restaurantService, 'fetchRestaurants')
      .mockReturnValueOnce(pendingPromise)
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce({
        success: true,
        data: [
          {
            id: 'rest-1',
            name: 'Sate Nusantara',
            description: 'Charcoal grilled satay',
            address: 'Jl. Thamrin No. 8',
            deliveryFee: 10000,
            isOpen: true,
            menuCount: 4,
          },
        ],
        meta: { page: 1, limit: 9, total: 1, totalPages: 1 },
      });

    renderAt('/restaurants');

    expect(screen.getByRole('status', { name: /Loading/i })).toBeInTheDocument();

    // Trigger rejection from second call by resolving first empty then clicking or re-rendering
    resolveFirst({
      success: true,
      data: [],
      meta: { page: 1, limit: 9, total: 0, totalPages: 1 },
    });

    expect(await screen.findByText(/No Restaurants Found/i)).toBeInTheDocument();

    // Submit search with a keyword to trigger rejected call (2nd mock)
    fireEvent.change(screen.getByLabelText(/Search restaurants/i), {
      target: { value: 'Sate' },
    });
    fireEvent.submit(screen.getByLabelText(/Search restaurants/i).closest('form'));
    expect(await screen.findByText(/Unable to Load Restaurants/i)).toBeInTheDocument();
    expect(screen.getByText(/Network down/i)).toBeInTheDocument();

    // Click retry to trigger 3rd mock (success)
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    expect(await screen.findByText('Sate Nusantara')).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(3);
  });

  test('renders restaurant detail page with menu items', async () => {
    vi.spyOn(restaurantService, 'fetchRestaurantById').mockResolvedValue({
      success: true,
      data: {
        id: 'rest-1',
        name: 'Bakmi Jaya',
        description: 'Handmade noodles daily',
        address: 'Jl. Asia Afrika No. 12',
        phone: '0812345678',
        deliveryFee: 8000,
        isOpen: true,
        menuItems: [
          {
            id: 'menu-1',
            restaurantId: 'rest-1',
            categoryId: 'cat-1',
            name: 'Bakmi Ayam Jamur',
            description: 'Savory chicken mushroom noodles',
            price: 32000,
            stock: 15,
            isAvailable: true,
            category: { id: 'cat-1', name: 'Noodles' },
          },
        ],
      },
    });

    renderAt('/restaurants/rest-1');

    expect(await screen.findByRole('heading', { name: 'Bakmi Jaya' })).toBeInTheDocument();
    expect(screen.getByText('Bakmi Ayam Jamur')).toBeInTheDocument();
  });

  test('renders menu listing with categories and pagination', async () => {
    vi.spyOn(categoryService, 'fetchCategories').mockResolvedValue({
      success: true,
      data: [{ id: 'cat-1', name: 'Rice Bowls' }],
    });
    vi.spyOn(menuService, 'fetchMenus').mockResolvedValue({
      success: true,
      data: [
        {
          id: 'menu-1',
          name: 'Nasi Rendang',
          description: 'Slow-cooked beef rendang',
          price: 45000,
          stock: 12,
          isAvailable: true,
          category: { id: 'cat-1', name: 'Rice Bowls' },
          restaurant: { id: 'rest-1', name: 'Padang Express' },
        },
      ],
      meta: { page: 1, limit: 9, total: 12, totalPages: 2 },
    });

    renderAt('/menus');

    expect(await screen.findByText('Nasi Rendang')).toBeInTheDocument();
    expect(screen.getByText('Padang Express')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Next/i })).toBeEnabled();
  });

  test('protects OWNER routes from CUSTOMER role', async () => {
    window.sessionStorage.setItem('foodorder_auth_token', 'customer-token');
    vi.spyOn(authService, 'fetchMeRequest').mockResolvedValue({
      success: true,
      data: {
        user: {
          id: 'u-cust',
          name: 'Customer User',
          email: 'cust@example.com',
          role: 'CUSTOMER',
        },
      },
    });

    renderAt('/owner/menus/new');

    expect(
      await screen.findByRole('heading', { name: /Access Denied/i })
    ).toBeInTheDocument();
  });

  test('allows OWNER to add and edit menu items', async () => {
    window.sessionStorage.setItem('foodorder_auth_token', 'owner-token');
    vi.spyOn(authService, 'fetchMeRequest').mockResolvedValue({
      success: true,
      data: {
        user: {
          id: 'u-owner',
          name: 'Owner User',
          email: 'owner@example.com',
          role: 'RESTAURANT_OWNER',
        },
      },
    });
    vi.spyOn(restaurantService, 'fetchMyRestaurants').mockResolvedValue({
      success: true,
      data: [
        {
          id: 'rest-1',
          name: 'Owner Kitchen',
          address: 'Jl. Merdeka 1',
          deliveryFee: 5000,
          isOpen: true,
          menuCount: 1,
        },
      ],
    });
    vi.spyOn(categoryService, 'fetchCategories').mockResolvedValue({
      success: true,
      data: [{ id: 'cat-1', name: 'Main Course' }],
    });
    vi.spyOn(menuService, 'fetchMyMenus').mockResolvedValue({
      success: true,
      data: [],
    });
    const createSpy = vi.spyOn(menuService, 'createMenu').mockResolvedValue({
      success: true,
      data: { id: 'menu-new', name: 'Ayam Bakar' },
    });

    const firstRender = renderAt('/owner/menus/new');

    expect(
      await screen.findByRole('heading', { name: /Add Menu Item/i })
    ).toBeInTheDocument();

    const nameInput = await screen.findByLabelText(/Menu Item Name/i);
    fireEvent.change(nameInput, {
      target: { value: 'Ayam Bakar' },
    });
    fireEvent.change(screen.getByLabelText(/Price/i), {
      target: { value: '30000' },
    });
    fireEvent.change(screen.getByLabelText(/Stock/i), {
      target: { value: '20' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Create Menu Item/i }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          restaurantId: 'rest-1',
          categoryId: 'cat-1',
          name: 'Ayam Bakar',
          price: 30000,
          stock: 20,
        })
      );
    });

    firstRender.unmount();

    // Test Edit Menu Page
    vi.spyOn(menuService, 'fetchMenuById').mockResolvedValue({
      success: true,
      data: {
        id: 'menu-1',
        restaurantId: 'rest-1',
        categoryId: 'cat-1',
        name: 'Ayam Bakar',
        description: 'Grilled chicken',
        price: 30000,
        stock: 20,
        isAvailable: true,
      },
    });
    const updateSpy = vi.spyOn(menuService, 'updateMenu').mockResolvedValue({
      success: true,
      data: { id: 'menu-1', name: 'Ayam Bakar Madu', price: 35000 },
    });

    renderAt('/owner/menus/menu-1/edit');

    expect(
      await screen.findByRole('heading', { name: /Edit Menu Item/i })
    ).toBeInTheDocument();

    const editNameInput = await screen.findByLabelText(/Menu Item Name/i);
    fireEvent.change(editNameInput, {
      target: { value: 'Ayam Bakar Madu' },
    });
    fireEvent.change(screen.getByLabelText(/Price/i), {
      target: { value: '35000' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Update Menu Item/i }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        'menu-1',
        expect.objectContaining({
          name: 'Ayam Bakar Madu',
          price: 35000,
        })
      );
    });
  });
});
