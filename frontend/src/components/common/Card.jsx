export function Card({ children, className = '' }) {
  return (
    <div
      className={`rounded-2xl border border-orange-100/80 bg-white p-5 shadow-sm transition-shadow hover:shadow-md ${className}`}
    >
      {children}
    </div>
  );
}
