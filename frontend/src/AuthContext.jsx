import { createContext, useContext, useEffect, useState } from 'react';
import { api, clearToken, getToken, setToken } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [participant, setParticipant] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    if (!getToken()) {
      setLoading(false);
      return;
    }
    api('/auth/me')
      .then((data) => {
        if (!active) return;
        setUser(data.user);
        setParticipant(data.participant);
      })
      .catch(() => clearToken())
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const persist = (data) => {
    setToken(data.token);
    setUser(data.user);
    setParticipant(data.participant);
  };

  const login = async (credentials) => {
    const data = await api('/auth/login', { method: 'POST', body: credentials });
    persist(data);
    return data;
  };

  const register = async (payload) => {
    const data = await api('/auth/register', { method: 'POST', body: payload });
    persist(data);
    return data;
  };

  const logout = () => {
    clearToken();
    setUser(null);
    setParticipant(null);
  };

  const refreshParticipant = async () => {
    if (!user || user.role === 'admin') return;
    const data = await api('/participants/me');
    setParticipant(data);
  };

  return (
    <AuthContext.Provider value={{ user, participant, loading, login, register, logout, refreshParticipant }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
