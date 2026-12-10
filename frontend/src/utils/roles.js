export const ROLES = Object.freeze({
  CUSTOMER: 'CUSTOMER',
  OWNER: 'RESTAURANT_OWNER',
  RESTAURANT_OWNER: 'RESTAURANT_OWNER',
  ADMIN: 'ADMIN',
});

export function normalizeRole(role) {
  if (!role) return '';
  const upper = String(role).trim().toUpperCase();
  return upper === 'OWNER' ? ROLES.RESTAURANT_OWNER : upper;
}

export function getDashboardPathByRole(role) {
  const normalized = normalizeRole(role);
  if (normalized === ROLES.ADMIN) return '/admin';
  if (normalized === ROLES.RESTAURANT_OWNER) return '/owner';
  if (normalized === ROLES.CUSTOMER) return '/customer';
  return '/';
}

export function formatRoleLabel(role) {
  const normalized = normalizeRole(role);
  if (normalized === ROLES.RESTAURANT_OWNER) return 'Owner';
  if (normalized === ROLES.ADMIN) return 'Admin';
  if (normalized === ROLES.CUSTOMER) return 'Customer';
  return 'Guest';
}
