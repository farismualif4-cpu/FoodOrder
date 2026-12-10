import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from './auth-context';
import { setUnauthorizedHandler } from '../services/api';
import {
  fetchMeRequest,
  loginRequest,
  logoutRequest,
  registerRequest,
} from '../services/auth.service';
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from '../utils/authStorage';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));

  const clearSession = useCallback(() => {
    clearStoredToken();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  useEffect(() => {
    let cancelled = false;

    async function hydrateSession() {
      const existingToken = getStoredToken();
      if (!existingToken) {
        if (!cancelled) {
          setLoading(false);
        }
        return;
      }

      try {
        const response = await fetchMeRequest();
        if (!cancelled) {
          setUser(response.data?.user || null);
        }
      } catch {
        if (!cancelled) {
          clearSession();
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    hydrateSession();
    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  const login = useCallback(async (credentials) => {
    const response = await loginRequest(credentials);
    const { user: authenticatedUser, token: accessToken } = response.data;
    setStoredToken(accessToken);
    setToken(accessToken);
    setUser(authenticatedUser);
    return authenticatedUser;
  }, []);

  const register = useCallback(async (payload) => {
    const response = await registerRequest(payload);
    const { user: createdUser, token: accessToken } = response.data;
    setStoredToken(accessToken);
    setToken(accessToken);
    setUser(createdUser);
    return createdUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await logoutRequest();
      }
    } catch {
      // Clear local session even if server logout fails
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(user && token),
      login,
      register,
      logout,
    }),
    [user, token, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
