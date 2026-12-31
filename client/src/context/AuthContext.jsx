import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getToken, setToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [health, setHealth] = useState({ apiOnline: false, dbConnected: false, state: 'checking' });
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const checkHealth = useCallback(async () => {
    try {
      const data = await api.get('/health');
      setHealth({
        apiOnline: true,
        dbConnected: Boolean(data?.database?.connected),
        state: data?.database?.state || 'unknown',
      });
    } catch {
      setHealth({ apiOnline: false, dbConnected: false, state: 'offline' });
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await api.get('/auth/me');
      setUser(data.user);
    } catch {
      setToken('');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
    refreshUser();
  }, [checkHealth, refreshUser]);

  const login = async (email, password, role) => {
    const data = await api.post('/auth/login', { email, password, role });
    setToken(data.token);
    setUser(data.user);
    notify(`Welcome back, ${data.user.fullName}!`, 'success');
    return data.user;
  };

  const register = async (payload) => {
    const data = await api.post('/auth/register', payload);
    setToken(data.token);
    setUser(data.user);
    notify(`Account created! Welcome, ${data.user.fullName}.`, 'success');
    return data.user;
  };

  const logout = () => {
    setToken('');
    setUser(null);
    notify('You have been logged out.', 'info');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        health,
        checkHealth,
        refreshUser,
        login,
        register,
        logout,
        notify,
      }}
    >
      {children}
      <div className="toast-container">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            {t.message}
          </div>
        ))}
      </div>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
