import { UtensilsCrossed } from 'lucide-react';

export function EmptyState({ title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-orange-200 bg-white px-6 py-12 text-center">
      <div className="mb-3 rounded-full bg-primary-light p-3 text-primary">
        <UtensilsCrossed className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-navy">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-navy-muted">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
