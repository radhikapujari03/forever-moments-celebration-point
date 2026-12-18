import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from '../context/authContext';
import { setAuthToken } from '../services/api';
import { authService } from '../services/authService';

function applySessionPayload(payload) {
  setAuthToken(payload?.accessToken);
  return payload?.user || null;
}

export function AdminAuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const response = await authService.getMe();
        const candidate = response?.data?.user || null;
        if (!cancelled) {
          if (candidate?.role === 'admin') {
            setUser(candidate);
          } else {
            setAuthToken(null);
            setUser(null);
          }
        }
      } catch {
        if (!cancelled) {
          setAuthToken(null);
          setUser(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const response = await authService.login(credentials);
    const nextUser = applySessionPayload(response.data);
    if (nextUser?.role !== 'admin') {
      try {
        await authService.logout();
      } catch {
        // Ignore cleanup errors.
      }
      setAuthToken(null);
      setUser(null);
      const err = new Error('Administrator privileges are required to sign in here.');
      err.statusCode = 403;
      throw err;
    }
    setUser(nextUser);
    return nextUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setAuthToken(null);
      setUser(null);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const response = await authService.getMe();
    const candidate = response?.data?.user || null;
    if (candidate?.role !== 'admin') {
      setAuthToken(null);
      setUser(null);
      return null;
    }
    setUser(candidate);
    return candidate;
  }, []);

  const changePassword = useCallback(async (payload) => {
    const response = await authService.changePassword(payload);
    const nextUser = applySessionPayload(response.data);
    if (nextUser?.role === 'admin') setUser(nextUser);
    return response;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user && user.role === 'admin'),
      isAdmin: user?.role === 'admin',
      login,
      logout,
      refreshUser,
      changePassword,
    }),
    [user, loading, login, logout, refreshUser, changePassword]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
