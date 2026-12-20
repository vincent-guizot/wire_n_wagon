import React, { createContext, useContext, useState, useEffect } from 'react';
import authService from '../services/auth.service.js';
import { clearSession, getStoredTokens, saveSession } from '../services/api.js';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(getStoredTokens().accessToken);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const { accessToken } = getStoredTokens();
      if (accessToken) {
        try {
          const res = await authService.getMe();
          setUser(res.data);
        } catch {
          clearSession();
          setToken(null);
          setUser(null);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (identifier, password) => {
    const session = await authService.login(identifier, password);
    saveSession(session);
    setToken(session.accessToken);
    setUser(session.user);
    return session.user;
  };

  const register = async (username, email, password) => {
    const session = await authService.register(username, email, password);
    saveSession(session);
    setToken(session.accessToken);
    setUser(session.user);
    return session.user;
  };

  const logout = () => {
    clearSession();
    setToken(null);
    setUser(null);
    window.location.href = '/login';
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

export function AppProviders({ children }) {
  return <AuthProvider>{children}</AuthProvider>;
}

export default AuthContext;
