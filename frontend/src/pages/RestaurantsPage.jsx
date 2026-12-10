import { useCallback, useEffect, useState } from 'react';
import { Search, Store } from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { Pagination } from '../components/common/Pagination';
import { RestaurantCard } from '../components/restaurant/RestaurantCard';
import { fetchRestaurants } from '../services/restaurant.service';

export function RestaurantsPage() {
  const [restaurants, setRestaurants] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 9, total: 0, totalPages: 1 });
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [openOnly, setOpenOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRestaurants = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetchRestaurants({
        page,
        limit: 9,
        ...(search ? { search } : {}),
        ...(openOnly ? { isOpen: true } : {}),
      });
      setRestaurants(response.data || []);
      setMeta(response.meta || { page: 1, limit: 9, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.message || 'Failed to load restaurants');
    } finally {
      setLoading(false);
    }
  }, [page, search, openOnly]);

  useEffect(() => {
    loadRestaurants();
  }, [loadRestaurants]);

  function handleSearchSubmit(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-orange-100">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary-dark">
              <Store className="h-3.5 w-3.5" />
              Partner Kitchens
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-navy">
              Browse Restaurants
            </h1>
            <p className="mt-1 text-sm text-navy-muted">
              Discover fresh meals from verified local restaurants.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-navy-muted" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search restaurants by name or location..."
              aria-label="Search restaurants"
              className="w-full rounded-xl border border-slate-200 bg-cream/60 py-2.5 pl-10 pr-4 text-sm text-navy focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-cream/50 px-3.5 py-2.5 text-xs font-semibold text-navy">
            <input
              type="checkbox"
              checked={openOnly}
              onChange={(e) => {
                setPage(1);
                setOpenOnly(e.target.checked);
              }}
              className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
            />
            Open Now Only
          </label>

          <button
            type="submit"
            className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-dark"
          >
            Search
          </button>
        </form>
      </section>

      {loading && <LoadingSkeleton rows={4} />}

      {!loading && error && (
        <ErrorState
          title="Unable to Load Restaurants"
          message={error}
          onRetry={loadRestaurants}
        />
      )}

      {!loading && !error && restaurants.length === 0 && (
        <EmptyState
          title="No Restaurants Found"
          description="Try adjusting your search keywords or open status filter."
        />
      )}

      {!loading && !error && restaurants.length > 0 && (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {restaurants.map((restaurant) => (
              <RestaurantCard key={restaurant.id} restaurant={restaurant} />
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
