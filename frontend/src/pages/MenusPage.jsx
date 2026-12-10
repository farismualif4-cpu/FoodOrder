import { useCallback, useEffect, useState } from 'react';
import { Search, UtensilsCrossed } from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { Pagination } from '../components/common/Pagination';
import { MenuCard } from '../components/menu/MenuCard';
import { fetchCategories } from '../services/category.service';
import { fetchMenus } from '../services/menu.service';

export function MenusPage() {
  const [menus, setMenus] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 9, total: 0, totalPages: 1 });
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchCategories({ limit: 100 })
      .then((res) => setCategories(res.data || []))
      .catch(() => setCategories([]));
  }, []);

  const loadMenus = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetchMenus({
        page,
        limit: 9,
        sort,
        ...(search ? { search } : {}),
        ...(categoryId ? { categoryId } : {}),
      });
      setMenus(response.data || []);
      setMeta(response.meta || { page: 1, limit: 9, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.message || 'Failed to load menu items');
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryId, sort]);

  useEffect(() => {
    loadMenus();
  }, [loadMenus]);

  function handleSearchSubmit(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-orange-100">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary-dark">
          <UtensilsCrossed className="h-3.5 w-3.5" />
          Curated Dishes
        </span>
        <h1 className="mt-2 text-2xl font-extrabold text-navy">Browse Food Menus</h1>
        <p className="mt-1 text-sm text-navy-muted">
          Search dishes across all restaurants, filter by category, and sort by price.
        </p>

        <form
          onSubmit={handleSearchSubmit}
          className="mt-5 grid gap-3 md:grid-cols-4"
        >
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-navy-muted" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search food name or restaurant..."
              aria-label="Search menus"
              className="w-full rounded-xl border border-slate-200 bg-cream/60 py-2.5 pl-10 pr-4 text-sm text-navy focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <select
            value={categoryId}
            onChange={(e) => {
              setPage(1);
              setCategoryId(e.target.value);
            }}
            aria-label="Filter by category"
            className="rounded-xl border border-slate-200 bg-cream/60 px-3.5 py-2.5 text-sm text-navy focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <select
              value={sort}
              onChange={(e) => {
                setPage(1);
                setSort(e.target.value);
              }}
              aria-label="Sort menus"
              className="flex-1 rounded-xl border border-slate-200 bg-cream/60 px-3 py-2.5 text-sm text-navy focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="newest">Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
            </select>
            <button
              type="submit"
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-dark"
            >
              Go
            </button>
          </div>
        </form>
      </section>

      {loading && <LoadingSkeleton rows={4} />}

      {!loading && error && (
        <ErrorState
          title="Unable to Load Menus"
          message={error}
          onRetry={loadMenus}
        />
      )}

      {!loading && !error && menus.length === 0 && (
        <EmptyState
          title="No Menu Items Found"
          description="Try another search query or category filter."
        />
      )}

      {!loading && !error && menus.length > 0 && (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {menus.map((item) => (
              <MenuCard key={item.id} item={item} />
            ))}
          </div>

          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
