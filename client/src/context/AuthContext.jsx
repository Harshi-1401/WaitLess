import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getCurrentAccount, loginAccount } from '../services/authService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!window.localStorage.getItem('waitless-token')) {
      setLoading(false);
      return;
    }

    getCurrentAccount()
      .then((result) => setUser(result.user))
      .catch(() => window.localStorage.removeItem('waitless-token'))
      .finally(() => setLoading(false));
  }, []);

  async function signIn(details) {
    const result = await loginAccount(details);
    window.localStorage.setItem('waitless-token', result.token);
    setUser(result.user);
    return result.user;
  }

  function signOut() {
    window.localStorage.removeItem('waitless-token');
    setUser(null);
  }

  const value = useMemo(() => ({ user, loading, signIn, signOut }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
