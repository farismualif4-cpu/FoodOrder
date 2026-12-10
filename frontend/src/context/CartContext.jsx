import { useCallback, useEffect, useMemo, useState } from 'react';
import { CartContext } from './cart-context';
import { useAuth } from '../hooks/useAuth';
import {
  addCartItem,
  clearCartRequest,
  fetchCart,
  removeCartItem,
  updateCartItem,
} from '../services/cart.service';
import { normalizeRole, ROLES } from '../utils/roles';

const EMPTY_CART = {
  id: null,
  restaurantId: null,
  restaurant: null,
  items: [],
  itemCount: 0,
  subtotal: 0,
  deliveryFee: 0,
  totalAmount: 0,
};

export function CartProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const isCustomer = normalizeRole(user?.role) === ROLES.CUSTOMER;

  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated || !isCustomer) {
      setCart(EMPTY_CART);
      return EMPTY_CART;
    }

    setLoading(true);
    try {
      const response = await fetchCart();
      const nextCart = response.data || EMPTY_CART;
      setCart(nextCart);
      return nextCart;
    } catch {
      return EMPTY_CART;
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, isCustomer]);

  useEffect(() => {
    if (isAuthenticated && isCustomer) {
      refreshCart();
    } else {
      setCart(EMPTY_CART);
    }
  }, [isAuthenticated, isCustomer, refreshCart]);

  const addItem = useCallback(async ({ menuItemId, quantity = 1, replaceCart = false }) => {
    const response = await addCartItem({ menuItemId, quantity, replaceCart });
    setCart(response.data || EMPTY_CART);
    return response.data;
  }, []);

  const updateQuantity = useCallback(async (itemId, quantity) => {
    const response = await updateCartItem(itemId, quantity);
    setCart(response.data || EMPTY_CART);
    return response.data;
  }, []);

  const removeItem = useCallback(async (itemId) => {
    const response = await removeCartItem(itemId);
    setCart(response.data || EMPTY_CART);
    return response.data;
  }, []);

  const clearCart = useCallback(async () => {
    const response = await clearCartRequest();
    setCart(response.data || EMPTY_CART);
    return response.data;
  }, []);

  const resetLocalCart = useCallback(() => {
    setCart(EMPTY_CART);
  }, []);

  const value = useMemo(
    () => ({
      cart,
      loading,
      itemCount: cart.itemCount || 0,
      refreshCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      resetLocalCart,
    }),
    [cart, loading, refreshCart, addItem, updateQuantity, removeItem, clearCart, resetLocalCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
