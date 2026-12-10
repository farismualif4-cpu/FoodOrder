import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { Toast } from '../components/common/Toast';
import {
  createCategory,
  deleteCategory,
  fetchCategories,
} from '../services/category.service';

export function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'info' });

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetchCategories({ limit: 100, includeInactive: true });
      setCategories(response.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  async function handleCreate(event) {
    event.preventDefault();
    if (name.trim().length < 2) {
      setToast({ message: 'Category name must be at least 2 characters.', type: 'error' });
      return;
    }

    setSubmitting(true);
    try {
      await createCategory({
        name: name.trim(),
        description: description.trim() || undefined,
      });
      setName('');
      setDescription('');
      setToast({ message: 'Category created successfully.', type: 'success' });
      await loadCategories();
    } catch (err) {
      setToast({ message: err.message || 'Failed to create category.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    try {
      await deleteCategory(id);
      setToast({ message: 'Category deleted.', type: 'success' });
      await loadCategories();
    } catch (err) {
      setToast({ message: err.message || 'Failed to delete category.', type: 'error' });
    }
  }

  return (
    <div className="space-y-6">
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'info' })}
      />

      <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-orange-100">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary-dark">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Portal
          </span>
          <Link
            to="/admin"
            className="inline-flex items-center gap-1 text-xs font-semibold text-navy-muted hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Admin Dashboard
          </Link>
        </div>
        <h1 className="mt-2 text-2xl font-extrabold text-navy">
          Category Management
        </h1>
        <p className="mt-1 text-sm text-navy-muted">
          Manage food categories used across all partner restaurants.
        </p>

        <form onSubmit={handleCreate} className="mt-5 grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Category name (e.g. Rice Bowls)"
            aria-label="Category name"
            className="rounded-xl border border-slate-200 bg-cream/60 px-3.5 py-2.5 text-sm text-navy focus:border-primary focus:bg-white focus:outline-none"
            required
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional description"
            aria-label="Category description"
            className="rounded-xl border border-slate-200 bg-cream/60 px-3.5 py-2.5 text-sm text-navy focus:border-primary focus:bg-white focus:outline-none"
          />
          <Button type="submit" disabled={submitting}>
            <Plus className="h-4 w-4" />
            {submitting ? 'Adding...' : 'Add Category'}
          </Button>
        </form>
      </section>

      {loading && <LoadingSkeleton rows={3} />}

      {!loading && error && (
        <ErrorState
          title="Unable to Load Categories"
          message={error}
          onRetry={loadCategories}
        />
      )}

      {!loading && !error && categories.length === 0 && (
        <EmptyState
          title="No Categories Created"
          description="Create your first food category above."
        />
      )}

      {!loading && !error && categories.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Card key={cat.id} className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-navy">{cat.name}</h3>
                {cat.description && (
                  <p className="mt-1 text-xs text-navy-muted">{cat.description}</p>
                )}
                <p className="mt-2 text-xs font-semibold text-primary-dark">
                  {cat.menuCount ?? 0} menu items
                </p>
              </div>
              <Button
                variant="ghost"
                onClick={() => handleDelete(cat.id)}
                aria-label={`Delete ${cat.name}`}
                className="p-2 text-red-600 hover:bg-red-50 hover:text-red-700"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
