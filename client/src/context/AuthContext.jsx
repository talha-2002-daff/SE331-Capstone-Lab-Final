import { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/auth/me').then((res) => {
      setUser(res.success ? res.data.user : null);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    const timer = setInterval(async () => {
      const res = await apiRequest('/auth/me');
      if (res.status === 401) setUser(null);
    }, 60 * 1000);
    return () => clearInterval(timer);
  }, [user]);

  async function login(email, password) {
    const res = await apiRequest('/auth/login', 'POST', { email, password });
    if (res.success) setUser(res.data.user);
    return res;
  }

  async function logout() {
    await apiRequest('/auth/logout', 'POST');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
