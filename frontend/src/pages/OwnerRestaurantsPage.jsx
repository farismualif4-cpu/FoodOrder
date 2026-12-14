import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Edit3,
  Plus,
  Store,
  ToggleLeft,
  ToggleRight,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { Toast } from '../components/common/Toast';
import {
  deleteMenu,
  fetchMyMenus,
  updateMenuAvailability,
} from '../services/menu.service';
import {
  createRestaurant,
  deleteRestaurant,
  fetchMyRestaurants,
  updateRestaurant,
} from '../services/restaurant.service';
import { formatCurrency } from '../utils/formatters';

const emptyRestaurantForm = {
  name: '',
  description: '',
  address: '',
  phone: '',
  deliveryFee: 0,
  isOpen: true,
};

export function OwnerRestaurantsPage() {
  const [restaurants, setRestaurants] = useState([]);
  const [menus, setMenus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'info' });

  const [showForm, setShowForm] = useState(false);
  const [editingRestaurantId, setEditingRestaurantId] = useState(null);
  const [form, setForm] = useState(emptyRestaurantForm);
  const [saving, setSaving] = useState(false);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [restRes, menuRes] = await Promise.all([
        fetchMyRestaurants({ limit: 50 }),
        fetchMyMenus({ limit: 50 }),
      ]);
      setRestaurants(restRes.data || []);
      setMenus(menuRes.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load restaurant management workspace');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  function openCreateForm() {
    setEditingRestaurantId(null);
    setForm(emptyRestaurantForm);
    setShowForm(true);
  }

  function openEditForm(restaurant) {
    setEditingRestaurantId(restaurant.id);
    setForm({
      name: restaurant.name || '',
      description: restaurant.description || '',
      address: restaurant.address || '',
      phone: restaurant.phone || '',
      deliveryFee: restaurant.deliveryFee ?? 0,
      isOpen: Boolean(restaurant.isOpen),
    });
    setShowForm(true);
  }

  async function handleSaveRestaurant(event) {
    event.preventDefault();
    if (form.name.trim().length < 2 || form.address.trim().length < 5) {
      setToast({
        message: 'Restaurant name (min 2 chars) and address (min 5 chars) are required.',
        type: 'error',
      });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        address: form.address.trim(),
        phone: form.phone.trim() || undefined,
        deliveryFee: Number(form.deliveryFee || 0),
        isOpen: Boolean(form.isOpen),
      };

      if (editingRestaurantId) {
        await updateRestaurant(editingRestaurantId, payload);
        setToast({ message: 'Restaurant updated successfully.', type: 'success' });
      } else {
        await createRestaurant(payload);
        setToast({ message: 'Restaurant created successfully.', type: 'success' });
      }
      setShowForm(false);
      await loadWorkspace();
    } catch (err) {
      setToast({ message: err.message || 'Failed to save restaurant.', type: 'error' });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteRestaurant(id) {
    if (!window.confirm('Are you sure you want to delete this restaurant?')) {
      return;
    }
    try {
      const response = await deleteRestaurant(id);
      setToast({
        message: response.data?.deactivated
          ? 'Restaurant deactivated because it has existing orders.'
          : 'Restaurant deleted successfully.',
        type: 'success',
      });
      await loadWorkspace();
    } catch (err) {
      setToast({ message: err.message || 'Failed to delete restaurant.', type: 'error' });
    }
  }

  async function handleToggleAvailability(item) {
    try {
      await updateMenuAvailability(item.id, !item.isAvailable);
      setToast({
        message: `${item.name} is now ${!item.isAvailable ? 'available' : 'unavailable'}.`,
        type: 'success',
      });
      await loadWorkspace();
    } catch (err) {
      setToast({
        message: err.message || 'Failed to update menu availability.',
        type: 'error',
      });
    }
  }

  async function handleDeleteMenu(id) {
    if (!window.confirm('Are you sure you want to delete this menu item?')) {
      return;
    }
    try {
      await deleteMenu(id);
      setToast({ message: 'Menu item deleted.', type: 'success' });
      await loadWorkspace();
    } catch (err) {
      setToast({ message: err.message || 'Failed to delete menu item.', type: 'error' });
    }
  }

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
            <Store className="h-3.5 w-3.5" />
            Owner Workspace
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-navy">
            Restaurant Owner Portal
          </h1>
          <p className="mt-1 text-sm text-navy-muted">
            Create and manage your restaurants, dishes, stock, and availability.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button variant="secondary" onClick={openCreateForm}>
            <Plus className="h-4 w-4" />
            New Restaurant
          </Button>
          <Link to="/owner/menus/new">
            <Button>
              <UtensilsCrossed className="h-4 w-4" />
              Add Menu Item
            </Button>
          </Link>
        </div>
      </section>

      {showForm && (
        <Card className="p-6">
          <h2 className="mb-4 text-lg font-bold text-navy">
            {editingRestaurantId ? 'Edit Restaurant' : 'Create New Restaurant'}
          </h2>
          <form onSubmit={handleSaveRestaurant} className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="rest-name"
                className="mb-1 block text-xs font-semibold text-navy"
              >
                Restaurant Name
              </label>
              <input
                id="rest-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-cream/60 px-3.5 py-2 text-sm text-navy focus:border-primary focus:bg-white focus:outline-none"
                required
              />
            </div>

            <div>
              <label
                htmlFor="rest-phone"
                className="mb-1 block text-xs font-semibold text-navy"
              >
                Phone
              </label>
              <input
                id="rest-phone"
                type="text"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-cream/60 px-3.5 py-2 text-sm text-navy focus:border-primary focus:bg-white focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="rest-address"
                className="mb-1 block text-xs font-semibold text-navy"
              >
                Address
              </label>
              <input
                id="rest-address"
                type="text"
                value={form.address}
                onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-cream/60 px-3.5 py-2 text-sm text-navy focus:border-primary focus:bg-white focus:outline-none"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="rest-description"
                className="mb-1 block text-xs font-semibold text-navy"
              >
                Description
              </label>
              <textarea
                id="rest-description"
                rows={2}
                value={form.description}
                onChange={(e) =>
                  setForm((p) => ({ ...p, description: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-cream/60 px-3.5 py-2 text-sm text-navy focus:border-primary focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="rest-delivery"
                className="mb-1 block text-xs font-semibold text-navy"
              >
                Delivery Fee (IDR)
              </label>
              <input
                id="rest-delivery"
                type="number"
                min="0"
                step="500"
                value={form.deliveryFee}
                onChange={(e) =>
                  setForm((p) => ({ ...p, deliveryFee: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-cream/60 px-3.5 py-2 text-sm text-navy focus:border-primary focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-navy">
                <input
                  type="checkbox"
                  checked={Boolean(form.isOpen)}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, isOpen: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-primary"
                />
                Restaurant is currently open
              </label>
            </div>

            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button variant="secondary" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save Restaurant'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {loading && <LoadingSkeleton rows={4} />}

      {!loading && error && (
        <ErrorState
          title="Unable to Load Owner Workspace"
          message={error}
          onRetry={loadWorkspace}
        />
      )}

      {!loading && !error && (
        <>
          <section className="space-y-3">
            <h2 className="text-lg font-extrabold text-navy">
              My Restaurants ({restaurants.length})
            </h2>

            {restaurants.length === 0 ? (
              <EmptyState
                title="No Restaurants Yet"
                description="Create your first restaurant to start adding food menu items."
                action={
                  <Button onClick={openCreateForm}>
                    <Plus className="h-4 w-4" />
                    Create Restaurant
                  </Button>
                }
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {restaurants.map((rest) => (
                  <Card key={rest.id} className="flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            to={`/restaurants/${rest.id}`}
                            className="text-base font-bold text-navy hover:text-primary"
                          >
                            {rest.name}
                          </Link>
                          <p className="text-xs text-navy-muted">{rest.address}</p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            rest.isOpen
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {rest.isOpen ? 'Open' : 'Closed'}
                        </span>
                      </div>
                      {rest.description && (
                        <p className="mt-2 text-xs text-navy-muted">
                          {rest.description}
                        </p>
                      )}
                      <p className="mt-2 text-xs font-semibold text-navy">
                        Delivery Fee: {formatCurrency(rest.deliveryFee)} ·{' '}
                        {rest.menuCount ?? 0} menu items
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 border-t border-orange-50 pt-3">
                      <Button
                        variant="secondary"
                        onClick={() => openEditForm(rest)}
                        className="px-3 py-1.5 text-xs"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => handleDeleteRestaurant(rest.id)}
                        className="px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-extrabold text-navy">
              My Menu Items ({menus.length})
            </h2>

            {menus.length === 0 ? (
              <EmptyState
                title="No Menu Items Yet"
                description="Add dishes to your restaurant so customers can discover them."
                action={
                  <Link to="/owner/menus/new">
                    <Button>
                      <Plus className="h-4 w-4" />
                      Add Menu Item
                    </Button>
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {menus.map((item) => (
                  <Card key={item.id} className="flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-navy">{item.name}</h3>
                        <span className="shrink-0 text-sm font-extrabold text-primary-dark">
                          {formatCurrency(item.price)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-navy-muted">
                        {item.restaurant?.name} · {item.category?.name}
                      </p>
                      <p className="mt-1 text-xs font-medium text-navy">
                        Stock: {item.stock} ·{' '}
                        <span
                          className={
                            item.isAvailable ? 'text-emerald-700' : 'text-slate-500'
                          }
                        >
                          {item.isAvailable ? 'Available' : 'Unavailable'}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 border-t border-orange-50 pt-3">
                      <Link to={`/owner/menus/${item.id}/edit`}>
                        <Button variant="secondary" className="px-3 py-1.5 text-xs">
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        onClick={() => handleToggleAvailability(item)}
                        className="px-3 py-1.5 text-xs"
                      >
                        {item.isAvailable ? (
                          <ToggleRight className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <ToggleLeft className="h-4 w-4 text-slate-400" />
                        )}
                        Toggle
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => handleDeleteMenu(item.id)}
                        className="px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
