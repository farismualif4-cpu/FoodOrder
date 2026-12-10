import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Edit3 } from 'lucide-react';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { MenuForm } from '../components/menu/MenuForm';
import { fetchCategories } from '../services/category.service';
import { fetchMenuById, updateMenu } from '../services/menu.service';

export function EditMenuPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [menuItem, setMenuItem] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadMenuDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [menuRes, catRes] = await Promise.all([
        fetchMenuById(id),
        fetchCategories({ limit: 100 }),
      ]);
      setMenuItem(menuRes.data);
      setCategories(catRes.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load menu item');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadMenuDetails();
  }, [loadMenuDetails]);

  async function handleUpdate(payload) {
    setSubmitting(true);
    try {
      await updateMenu(id, payload);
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
          <Edit3 className="h-3.5 w-3.5" />
          Edit Dish
        </span>
        <h1 className="mt-2 text-2xl font-extrabold text-navy">Edit Menu Item</h1>
      </div>

      {loading && <LoadingSkeleton rows={5} />}

      {!loading && error && (
        <ErrorState
          title="Unable to Load Menu Item"
          message={error}
          onRetry={loadMenuDetails}
        />
      )}

      {!loading && !error && menuItem && (
        <MenuForm
          isEdit
          initialValues={menuItem}
          categories={categories}
          onSubmit={handleUpdate}
          onCancel={() => navigate('/owner/restaurants')}
          submitting={submitting}
        />
      )}
    </div>
  );
}
