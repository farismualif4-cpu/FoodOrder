import { Link } from 'react-router-dom';
import { Package, ShoppingCart, Store, UtensilsCrossed } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';
import { Button } from '../common/Button';

export function MenuCard({
  item,
  showRestaurant = true,
  onAddToCart,
  adding = false,
}) {
  const inStock = item.isAvailable && item.stock > 0;

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="relative h-44 w-full bg-cream-dark">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary-light/80 to-cream-dark text-primary">
            <UtensilsCrossed className="h-11 w-11 opacity-80" />
          </div>
        )}

        {item.category?.name && (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-navy shadow-sm">
            {item.category.name}
          </span>
        )}

        <span
          className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-sm ${
            inStock
              ? 'bg-emerald-500 text-white'
              : 'bg-slate-700 text-white'
          }`}
        >
          {inStock ? 'Available' : 'Unavailable'}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-base font-bold text-navy">{item.name}</h3>
            <span className="shrink-0 text-sm font-extrabold text-primary-dark">
              {formatCurrency(item.price)}
            </span>
          </div>
          {item.description && (
            <p className="mt-1 line-clamp-2 text-xs text-navy-muted">
              {item.description}
            </p>
          )}
        </div>

        <div className="mt-4 space-y-3 border-t border-orange-50 pt-3">
          <div className="flex items-center justify-between text-xs text-navy-muted">
            {showRestaurant && item.restaurant ? (
              <Link
                to={`/restaurants/${item.restaurant.id}`}
                className="inline-flex items-center gap-1 font-semibold text-navy hover:text-primary"
              >
                <Store className="h-3.5 w-3.5 text-primary" />
                <span className="max-w-[140px] truncate">{item.restaurant.name}</span>
              </Link>
            ) : (
              <span />
            )}
            <span className="inline-flex items-center gap-1">
              <Package className="h-3.5 w-3.5 text-primary" />
              Stock: {item.stock}
            </span>
          </div>

          {onAddToCart && (
            <Button
              disabled={!inStock || adding}
              onClick={() => onAddToCart(item)}
              className="w-full py-2 text-xs"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              {!inStock ? 'Out of Stock' : adding ? 'Adding...' : 'Add to Cart'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
