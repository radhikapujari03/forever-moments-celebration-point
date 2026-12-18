import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from './authContext';
import { setAuthToken } from '../services/api';
import { authService } from '../services/authService';
import {
  claimBookingRequest,
  clearPendingBookingClaim,
  readPendingBookingClaim,
} from '../services/bookingService';

function applySessionPayload(payload) {
  setAuthToken(payload?.accessToken);
  return payload?.user || null;
}

async function claimPendingBookingIfAny() {
  const pending = readPendingBookingClaim();
  if (!pending?.claimToken || !pending?.bookingId) return;
  try {
    await claimBookingRequest(pending.bookingId, pending.claimToken);
    clearPendingBookingClaim();
  } catch {
    // Non-fatal: the booking may already be linked or expired.
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const response = await authService.getMe();
        if (!cancelled) setUser(response.data.user);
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
    await claimPendingBookingIfAny();
    setUser(nextUser);
    return nextUser;
  }, []);

  const register = useCallback(async (payload) => {
    const response = await authService.register(payload);
    const nextUser = applySessionPayload(response.data);
    await claimPendingBookingIfAny();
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
    setUser(response.data.user);
    return response.data.user;
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const response = await authService.updateProfile(payload);
    setUser(response.data.user);
    return response.data.user;
  }, []);

  const changePassword = useCallback(async (payload) => {
    const response = await authService.changePassword(payload);
    const nextUser = applySessionPayload(response.data);
    if (nextUser) setUser(nextUser);
    return response;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
      refreshUser,
      updateProfile,
      changePassword,
    }),
    [
      user,
      loading,
      login,
      register,
      logout,
      refreshUser,
      updateProfile,
      changePassword,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
