const ROLES = Object.freeze({
  CUSTOMER: 'CUSTOMER',
  OWNER: 'RESTAURANT_OWNER',
  RESTAURANT_OWNER: 'RESTAURANT_OWNER',
  ADMIN: 'ADMIN',
});

const ALL_ROLES = Object.freeze([ROLES.CUSTOMER, ROLES.RESTAURANT_OWNER, ROLES.ADMIN]);

function normalizeRole(role) {
  if (!role) return '';
  const upper = String(role).trim().toUpperCase();
  if (upper === 'OWNER') {
    return ROLES.RESTAURANT_OWNER;
  }
  return upper;
}

module.exports = {
  ROLES,
  ALL_ROLES,
  normalizeRole,
};
