import { createContext, useCallback, useContext, useState } from 'react';
import apiClient, { getAuthToken, setAuthToken } from '../api/client';

const AuthContext = createContext(null);

const USER_STORAGE_KEY = 'pos_auth_user';

const DEFAULT_DEMO_USER = {
  id: 1,
  name: 'Alex Rivera',
  email: 'admin@plateops.pos',
  role: 'super_admin',
  branch_id: null,
};

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : DEFAULT_DEMO_USER;
  } catch {
    return DEFAULT_DEMO_USER;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [token, setToken] = useState(() => getAuthToken());
  const [loading, setLoading] = useState(false);

  const login = useCallback(async (credentials) => {
    setLoading(true);
    try {
      const res = await apiClient.post('/auth/login', credentials);
      const { token: nextToken, user: nextUser } = res.data || {};
      if (nextToken) {
        setAuthToken(nextToken);
        setToken(nextToken);
      }
      if (nextUser) {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
        setUser(nextUser);
      }
      return res;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      if (getAuthToken()) {
        await apiClient.post('/auth/logout', {}, { suppressErrorToast: true });
      }
    } catch {
      // Ignore logout network errors when clearing local session
    } finally {
      setAuthToken(null);
      localStorage.removeItem(USER_STORAGE_KEY);
      setToken(null);
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token || user),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
