const crypto = require('crypto');

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

async function generateUniqueSlug(name, existsFn) {
  const base = slugify(name) || 'item';
  let candidate = base;

  if (!(await existsFn(candidate))) {
    return candidate;
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const suffix = crypto.randomBytes(2).toString('hex');
    candidate = `${base}-${suffix}`;
    if (!(await existsFn(candidate))) {
      return candidate;
    }
  }

  return `${base}-${Date.now()}`;
}

module.exports = {
  slugify,
  generateUniqueSlug,
};
