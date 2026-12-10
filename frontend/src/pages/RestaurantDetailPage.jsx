import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Phone, Store, Truck } from 'lucide-react';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { Toast } from '../components/common/Toast';
import { MenuCard } from '../components/menu/MenuCard';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { fetchRestaurantById } from '../services/restaurant.service';
import { formatCurrency } from '../utils/formatters';
import { normalizeRole, ROLES } from '../utils/roles';

export function RestaurantDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { addItem } = useCart();

  const [restaurant, setRestaurant] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addingId, setAddingId] = useState(null);
  const [replacePromptItem, setReplacePromptItem] = useState(null);
  const [toast, setToast] = useState({ message: '', type: 'info' });

  const isCustomer = !isAuthenticated || normalizeRole(user?.role) === ROLES.CUSTOMER;

  const loadRestaurant = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetchRestaurantById(id);
      setRestaurant(response.data);
    } catch (err) {
      setError(err.message || 'Failed to load restaurant details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadRestaurant();
  }, [loadRestaurant]);

  async function handleAddToCart(item, replaceCart = false) {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    setAddingId(item.id);
    try {
      await addItem({ menuItemId: item.id, quantity: 1, replaceCart });
      setReplacePromptItem(null);
      setToast({ message: `Added ${item.name} to cart.`, type: 'success' });
    } catch (err) {
      if (err.code === 'DIFFERENT_RESTAURANT') {
        setReplacePromptItem(item);
      } else {
        setToast({
          message: err.message || 'Unable to add item to cart.',
          type: 'error',
        });
      }
    } finally {
      setAddingId(null);
    }
  }

  if (loading) {
    return <LoadingSkeleton rows={5} />;
  }

  if (error) {
    return (
      <ErrorState
        title="Restaurant Unavailable"
        message={error}
        onRetry={loadRestaurant}
      />
    );
  }

  if (!restaurant) {
    return (
      <EmptyState
        title="Restaurant Not Found"
        description="The restaurant you are looking for does not exist."
      />
    );
  }

  const menuItems = restaurant.menuItems || [];
  const categories = Array.from(
    new Map(
      menuItems
        .filter((item) => item.category)
        .map((item) => [item.category.id, item.category])
    ).values()
  );

  const filteredMenus =
    selectedCategory === 'ALL'
      ? menuItems
      : menuItems.filter((item) => item.categoryId === selectedCategory);

  return (
    <div className="space-y-6">
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'info' })}
      />

      {replacePromptItem && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-200 bg-white p-4 shadow-sm"
        >
          <p className="text-sm font-medium text-navy">
            Your cart contains items from another restaurant. Replace cart with{' '}
            <span className="font-bold">{replacePromptItem.name}</span>?
          </p>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              onClick={() => setReplacePromptItem(null)}
              className="px-3 py-1.5 text-xs"
            >
              Keep Current Cart
            </Button>
            <Button
              onClick={() => handleAddToCart(replacePromptItem, true)}
              className="px-3 py-1.5 text-xs"
            >
              Replace Cart
            </Button>
          </div>
        </div>
      )}

      <Link
        to="/restaurants"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-muted hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Restaurants
      </Link>

      <section className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-orange-100">
        <div className="grid md:grid-cols-3">
          <div className="h-52 bg-cream-dark md:h-auto">
            {restaurant.imageUrl ? (
              <img
                src={restaurant.imageUrl}
                alt={restaurant.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full min-h-[180px] items-center justify-center bg-gradient-to-br from-primary-light to-cream-dark text-primary">
                <Store className="h-14 w-14 opacity-80" />
              </div>
            )}
          </div>

          <div className="p-6 md:col-span-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-extrabold text-navy sm:text-3xl">
                {restaurant.name}
              </h1>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  restaurant.isOpen
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {restaurant.isOpen ? 'Open Now' : 'Closed'}
              </span>
            </div>

            {restaurant.description && (
              <p className="mt-2 text-sm text-navy-muted">{restaurant.description}</p>
            )}

            <div className="mt-4 flex flex-wrap gap-4 text-xs font-medium text-navy-muted sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-primary" />
                {restaurant.address}
              </span>
              {restaurant.phone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-4 w-4 text-primary" />
                  {restaurant.phone}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-4 w-4 text-primary" />
                Delivery Fee: {formatCurrency(restaurant.deliveryFee)}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-navy">Menu Items</h2>
          {categories.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory('ALL')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  selectedCategory === 'ALL'
                    ? 'bg-primary text-white'
                    : 'bg-white text-navy-muted ring-1 ring-orange-100 hover:bg-primary-light/50'
                }`}
              >
                All ({menuItems.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    selectedCategory === cat.id
                      ? 'bg-primary text-white'
                      : 'bg-white text-navy-muted ring-1 ring-orange-100 hover:bg-primary-light/50'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {filteredMenus.length === 0 ? (
          <EmptyState
            title="No Menu Items Yet"
            description="This restaurant has not published available items in this category yet."
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMenus.map((item) => (
              <MenuCard
                key={item.id}
                item={item}
                showRestaurant={false}
                onAddToCart={isCustomer ? (m) => handleAddToCart(m) : undefined}
                adding={addingId === item.id}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
