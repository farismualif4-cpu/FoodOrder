export function Button({
  children,
  variant = 'primary',
  type = 'button',
  className = '',
  disabled = false,
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50';

  const variants = {
    primary: 'bg-primary text-white shadow-sm hover:bg-primary-dark',
    secondary: 'bg-white text-navy border border-slate-200 hover:bg-cream-dark',
    ghost: 'bg-transparent text-navy-muted hover:bg-primary-light/60 hover:text-navy',
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`${base} ${variants[variant] || variants.primary} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
