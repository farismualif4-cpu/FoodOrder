const TOKEN_STORAGE_KEY = 'foodorder_auth_token';

let inMemoryToken = null;

export function getStoredToken() {
  if (inMemoryToken) {
    return inMemoryToken;
  }
  try {
    const stored = window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
    inMemoryToken = stored || null;
    return inMemoryToken;
  } catch {
    return inMemoryToken;
  }
}

export function setStoredToken(token) {
  inMemoryToken = token || null;
  try {
    if (token) {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted browser environments
  }
}

export function clearStoredToken() {
  setStoredToken(null);
}
