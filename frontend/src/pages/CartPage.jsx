import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { EmptyState } from '../components/common/EmptyState';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { Toast } from '../components/common/Toast';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { checkoutOrder } from '../services/order.service';
import { formatCurrency } from '../utils/formatters';

export function CartPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    cart,
    loading,
    updateQuantity,
    removeItem,
    clearCart,
    resetLocalCart,
  } = useCart();

  const [deliveryAddress, setDeliveryAddress] = useState(user?.address || '');
  const [notes, setNotes] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [busyItemId, setBusyItemId] = useState(null);
  const [toast, setToast] = useState({ message: '', type: 'info' });

  async function handleQuantityChange(item, nextQty) {
    if (nextQty < 1) return;
    setBusyItemId(item.id);
    try {
      await updateQuantity(item.id, nextQty);
    } catch (err) {
      setToast({
        message: err.message || 'Unable to update item quantity.',
        type: 'error',
      });
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleRemove(itemId) {
    setBusyItemId(itemId);
    try {
      await removeItem(itemId);
      setToast({ message: 'Item removed from cart.', type: 'info' });
    } catch (err) {
      setToast({
        message: err.message || 'Unable to remove item.',
        type: 'error',
      });
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleClear() {
    try {
      await clearCart();
      setConfirming(false);
      setToast({ message: 'Cart cleared.', type: 'info' });
    } catch (err) {
      setToast({ message: err.message || 'Unable to clear cart.', type: 'error' });
    }
  }

  function handleRequestCheckout(event) {
    event.preventDefault();
    if (deliveryAddress.trim().length < 5) {
      setToast({
        message: 'Please enter a valid delivery address (minimum 5 characters).',
        type: 'error',
      });
      return;
    }
    setConfirming(true);
  }

  async function handleConfirmCheckout() {
    setSubmitting(true);
    try {
      const response = await checkoutOrder({
        deliveryAddress: deliveryAddress.trim(),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      });
      resetLocalCart();
      navigate(`/orders/${response.data.id}`, { replace: true });
    } catch (err) {
      setToast({
        message: err.message || 'Checkout failed. Please review your cart.',
        type: 'error',
      });
      setConfirming(false);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <LoadingSkeleton rows={4} />;
  }

  const items = cart.items || [];

  return (
    <div className="space-y-6">
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'info' })}
      />

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-orange-100">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary-dark">
            <ShoppingBag className="h-3.5 w-3.5" />
            Shopping Cart
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-navy">Your Cart</h1>
          {cart.restaurant && (
            <p className="mt-1 text-sm text-navy-muted">
              Ordering from{' '}
              <Link
                to={`/restaurants/${cart.restaurant.id}`}
                className="font-semibold text-primary hover:underline"
              >
                {cart.restaurant.name}
              </Link>
            </p>
          )}
        </div>

        {items.length > 0 && (
          <Button variant="secondary" onClick={handleClear}>
            <Trash2 className="h-4 w-4 text-red-600" />
            Clear Cart
          </Button>
        )}
      </section>

      {items.length === 0 ? (
        <EmptyState
          title="Your Cart Is Empty"
          description="Browse restaurants and add delicious dishes to get started."
          action={
            <Link to="/menus">
              <Button>Browse Menus</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-2">
            {items.map((item) => (
              <Card
                key={item.id}
                className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
              >
                <div>
                  <h2 className="text-base font-bold text-navy">
                    {item.menuItem?.name}
                  </h2>
                  <p className="text-xs text-navy-muted">
                    {formatCurrency(item.unitPrice)} each · Stock:{' '}
                    {item.menuItem?.stock ?? 0}
                  </p>
                  <p className="mt-1 text-sm font-extrabold text-primary-dark">
                    Subtotal: {formatCurrency(item.subtotal)}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center rounded-xl border border-slate-200 bg-cream">
                    <button
                      type="button"
                      aria-label={`Decrease ${item.menuItem?.name}`}
                      disabled={item.quantity <= 1 || busyItemId === item.id}
                      onClick={() => handleQuantityChange(item, item.quantity - 1)}
                      className="p-2 text-navy hover:text-primary disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="min-w-[2rem] text-center text-sm font-bold text-navy">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase ${item.menuItem?.name}`}
                      disabled={
                        item.quantity >= (item.menuItem?.stock ?? 0) ||
                        busyItemId === item.id
                      }
                      onClick={() => handleQuantityChange(item, item.quantity + 1)}
                      className="p-2 text-navy hover:text-primary disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <Button
                    variant="ghost"
                    aria-label={`Remove ${item.menuItem?.name}`}
                    disabled={busyItemId === item.id}
                    onClick={() => handleRemove(item.id)}
                    className="p-2 text-red-600 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>

          <div>
            <Card className="space-y-4">
              <h2 className="text-lg font-extrabold text-navy">Order Summary</h2>

              <div className="space-y-2 border-b border-orange-100 pb-3 text-sm">
                <div className="flex justify-between text-navy-muted">
                  <span>Subtotal ({cart.itemCount} items)</span>
                  <span className="font-semibold text-navy">
                    {formatCurrency(cart.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-navy-muted">
                  <span>Delivery Fee</span>
                  <span className="font-semibold text-navy">
                    {formatCurrency(cart.deliveryFee)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 text-base font-extrabold text-navy">
                  <span>Total</span>
                  <span className="text-primary-dark">
                    {formatCurrency(cart.totalAmount)}
                  </span>
                </div>
              </div>

              {!confirming ? (
                <form onSubmit={handleRequestCheckout} className="space-y-3">
                  <div>
                    <label
                      htmlFor="checkout-address"
                      className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-navy"
                    >
                      <MapPin className="h-3.5 w-3.5 text-primary" />
                      Delivery Address
                    </label>
                    <textarea
                      id="checkout-address"
                      rows={2}
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="Enter your full delivery address..."
                      className="w-full rounded-xl border border-slate-200 bg-cream/60 px-3 py-2 text-sm text-navy focus:border-primary focus:bg-white focus:outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-notes"
                      className="mb-1 block text-xs font-semibold text-navy"
                    >
                      Order Notes (Optional)
                    </label>
                    <input
                      id="checkout-notes"
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. Less spicy, leave at lobby"
                      className="w-full rounded-xl border border-slate-200 bg-cream/60 px-3 py-2 text-sm text-navy focus:border-primary focus:bg-white focus:outline-none"
                    />
                  </div>

                  <Button type="submit" className="w-full">
                    Review & Checkout
                  </Button>
                </form>
              ) : (
                <div className="space-y-3 rounded-2xl border border-orange-200 bg-cream p-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-navy">
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                    Confirm Your Order
                  </div>
                  <p className="text-xs text-navy-muted">
                    Deliver to: <span className="font-semibold text-navy">{deliveryAddress}</span>
                  </p>
                  <p className="text-xs text-navy-muted">
                    Total charged:{' '}
                    <span className="font-bold text-primary-dark">
                      {formatCurrency(cart.totalAmount)}
                    </span>
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => setConfirming(false)}
                      disabled={submitting}
                      className="flex-1"
                    >
                      Back
                    </Button>
                    <Button
                      onClick={handleConfirmCheckout}
                      disabled={submitting}
                      className="flex-1"
                    >
                      {submitting ? 'Placing...' : 'Confirm Order'}
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
