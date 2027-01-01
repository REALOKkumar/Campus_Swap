import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/authApi';
import { setAuthToken, setUnauthorizedHandler } from '../api/client';

export const AuthContext = createContext(null);

function normalizeUser(rawUser) {
  if (!rawUser) return null;
  const id = rawUser._id || rawUser.id;
  return { ...rawUser, _id: id, id };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState('');

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setSessionExpiredMessage('Your session has expired. Please log in again.');
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const data = await authApi.me();
      setUser(normalizeUser(data.user));
    } catch {
      setAuthToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = useCallback(async (credentials) => {
    const data = await authApi.login(credentials);
    if (data.token) setAuthToken(data.token);
    const normalized = normalizeUser(data.user);
    setUser(normalized);
    setSessionExpiredMessage('');
    return normalized;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await authApi.register(payload);
    if (data.token) setAuthToken(data.token);
    const normalized = normalizeUser(data.user);
    setUser(normalized);
    setSessionExpiredMessage('');
    return normalized;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setAuthToken(null);
      setUser(null);
      setSessionExpiredMessage('');
    }
  }, []);

  const clearSessionExpiredMessage = useCallback(() => {
    setSessionExpiredMessage('');
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      sessionExpiredMessage,
      clearSessionExpiredMessage,
      login,
      register,
      logout,
      refreshSession,
    }),
    [
      user,
      loading,
      sessionExpiredMessage,
      clearSessionExpiredMessage,
      login,
      register,
      logout,
      refreshSession,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
