import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from './authContext';
import { setAuthToken } from '../services/adminApi';
import { authService } from '../services/authService';

const ADMIN_TAB_SESSION_KEY = 'fm_admin_session_active';
let staleCookieClearedOnBoot = false;

function hasTabAdminSession() {
  try {
    return window.sessionStorage.getItem(ADMIN_TAB_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function markTabAdminSession(active) {
  try {
    if (active) {
      window.sessionStorage.setItem(ADMIN_TAB_SESSION_KEY, '1');
    } else {
      window.sessionStorage.removeItem(ADMIN_TAB_SESSION_KEY);
    }
  } catch {
    // Ignore storage unavailability in restricted contexts.
  }
}

function isInsideAdminPath() {
  if (typeof window === 'undefined') return true;
  return window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/');
}

function applySessionPayload(payload) {
  setAuthToken(payload?.accessToken);
  return payload?.user || null;
}

export function AdminAuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const clearSessionLocallyAndRemotely = () => {
      markTabAdminSession(false);
      setUser(null);
      authService
        .logout()
        .catch(() => {})
        .finally(() => {
          setAuthToken(null);
        });
    };

    (async () => {
      // Do not auto-restore a stale persistent session when opening /admin
      // in a new tab or after leaving the admin area.
      if (!hasTabAdminSession()) {
        setAuthToken(null);
        setUser(null);
        setLoading(false);
        if (!staleCookieClearedOnBoot) {
          staleCookieClearedOnBoot = true;
          authService.logout().catch(() => {});
        }
        return;
      }

      try {
        const response = await authService.getMe();
        const candidate = response?.data?.user || null;
        if (!cancelled) {
          if (candidate?.role === 'admin') {
            setUser(candidate);
          } else {
            markTabAdminSession(false);
            setAuthToken(null);
            setUser(null);
          }
        }
      } catch {
        if (!cancelled) {
          markTabAdminSession(false);
          setAuthToken(null);
          setUser(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    const handlePageShow = (event) => {
      if (event.persisted && !hasTabAdminSession()) {
        clearSessionLocallyAndRemotely();
      }
    };
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      cancelled = true;
      window.removeEventListener('pageshow', handlePageShow);
      // Automatically log out whenever the user navigates away from /admin/*
      // back to customer routes (ignoring React StrictMode checks while still on /admin/*).
      if (!isInsideAdminPath() && hasTabAdminSession()) {
        staleCookieClearedOnBoot = true;
        clearSessionLocallyAndRemotely();
      }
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
      markTabAdminSession(false);
      setAuthToken(null);
      setUser(null);
      const err = new Error('Administrator privileges are required to sign in here.');
      err.statusCode = 403;
      throw err;
    }
    staleCookieClearedOnBoot = false;
    markTabAdminSession(true);
    setUser(nextUser);
    return nextUser;
  }, []);

  const logout = useCallback(async () => {
    markTabAdminSession(false);
    staleCookieClearedOnBoot = true;
    try {
      await authService.logout();
    } finally {
      setAuthToken(null);
      setUser(null);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    if (!hasTabAdminSession()) {
      setAuthToken(null);
      setUser(null);
      return null;
    }
    const response = await authService.getMe();
    const candidate = response?.data?.user || null;
    if (candidate?.role !== 'admin') {
      markTabAdminSession(false);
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
