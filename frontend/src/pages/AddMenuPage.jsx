import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, UtensilsCrossed } from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { MenuForm } from '../components/menu/MenuForm';
import { fetchCategories } from '../services/category.service';
import { createMenu } from '../services/menu.service';
import { fetchMyRestaurants } from '../services/restaurant.service';

export function AddMenuPage() {
  const navigate = useNavigate();
  const [restaurants, setRestaurants] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadFormDependencies = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [restRes, catRes] = await Promise.all([
        fetchMyRestaurants({ limit: 100 }),
        fetchCategories({ limit: 100 }),
      ]);
      setRestaurants(restRes.data || []);
      setCategories(catRes.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load restaurants and categories');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFormDependencies();
  }, [loadFormDependencies]);

  async function handleCreate(payload) {
    setSubmitting(true);
    try {
      await createMenu(payload);
      navigate('/owner/restaurants', { replace: true });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link
        to="/owner/restaurants"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-muted hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Management
      </Link>

      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary-dark">
          <UtensilsCrossed className="h-3.5 w-3.5" />
          New Dish
        </span>
        <h1 className="mt-2 text-2xl font-extrabold text-navy">Add Menu Item</h1>
      </div>

      {loading && <LoadingSkeleton rows={5} />}

      {!loading && error && (
        <ErrorState
          title="Unable to Load Form Data"
          message={error}
          onRetry={loadFormDependencies}
        />
      )}

      {!loading && !error && restaurants.length === 0 && (
        <EmptyState
          title="Create a Restaurant First"
          description="You need at least one restaurant before adding menu items."
          action={
            <Link
              to="/owner/restaurants"
              className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white"
            >
              Go to Restaurant Management
            </Link>
          }
        />
      )}

      {!loading && !error && restaurants.length > 0 && (
        <MenuForm
          restaurants={restaurants}
          categories={categories}
          onSubmit={handleCreate}
          onCancel={() => navigate('/owner/restaurants')}
          submitting={submitting}
        />
      )}
    </div>
  );
}
