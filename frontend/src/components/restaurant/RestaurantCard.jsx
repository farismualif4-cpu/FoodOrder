import { Link } from 'react-router-dom';
import { MapPin, Store, Truck } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';

export function RestaurantCard({ restaurant }) {
  return (
    <Link
      to={`/restaurants/${restaurant.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative h-40 w-full bg-cream-dark">
        {restaurant.imageUrl ? (
          <img
            src={restaurant.imageUrl}
            alt={restaurant.name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary-light to-cream-dark text-primary">
            <Store className="h-12 w-12 opacity-80" />
          </div>
        )}
        <span
          className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-xs font-bold shadow-sm ${
            restaurant.isOpen
              ? 'bg-emerald-500 text-white'
              : 'bg-slate-700 text-white'
          }`}
        >
          {restaurant.isOpen ? 'Open' : 'Closed'}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <h3 className="text-base font-bold text-navy group-hover:text-primary">
            {restaurant.name}
          </h3>
          {restaurant.description && (
            <p className="mt-1 line-clamp-2 text-xs text-navy-muted">
              {restaurant.description}
            </p>
          )}
        </div>

        <div className="mt-4 space-y-1.5 border-t border-orange-50 pt-3 text-xs text-navy-muted">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span className="truncate">{restaurant.address}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5">
              <Truck className="h-3.5 w-3.5 text-primary" />
              Delivery: {formatCurrency(restaurant.deliveryFee)}
            </span>
            {typeof restaurant.menuCount === 'number' && (
              <span className="font-semibold text-navy">
                {restaurant.menuCount} items
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
