import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { TOKEN_KEY, USER_KEY } from '../api/client';

const AuthContext = createContext(null);

// Reads the "exp" claim (seconds) from a JWT without verifying it.
// Only used to log out on time; the backend still verifies every token.
function tokenExpiry(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

function readSession() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return { token: null, user: null };
  const exp = tokenExpiry(token);
  if (!exp || exp <= Date.now()) {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    return { token: null, user: null };
  }
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    user = null;
  }
  return { token, user };
}

export function AuthProvider({ children }) {
  // Session is restored from localStorage, so it survives a page refresh
  const [session, setSession] = useState(readSession);
  // Message for the login page after a logout or expired session
  const [logoutNotice, setLogoutNotice] = useState(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const login = useCallback((token, user) => {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify({ _id: user._id, username: user.username, email: user.email }));
    setSession({ token, user });
    setLogoutNotice(null);
  }, []);

  const logout = useCallback(
    (notice) => {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      setSession({ token: null, user: null });
      setLogoutNotice(notice || null);
      queryClient.clear(); // drop cached employee data
      // replace: the protected page is removed from history, so Back cannot return to it
      navigate('/login', { replace: true, state: notice ? { notice } : undefined });
    },
    [navigate, queryClient]
  );

  // 401 from the API (see api/client.js) -> session expired or token invalid
  useEffect(() => {
    const onExpired = () => {
      if (localStorage.getItem(TOKEN_KEY)) logout({ severity: 'warning', text: 'Your session has expired. Please log in again.' });
    };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, [logout]);

  // Log out automatically when the token's expiry time is reached
  useEffect(() => {
    if (!session.token) return undefined;
    const exp = tokenExpiry(session.token);
    if (!exp) return undefined;
    const id = setTimeout(
      () => logout({ severity: 'warning', text: 'Your session has expired. Please log in again.' }),
      Math.max(exp - Date.now(), 0)
    );
    return () => clearTimeout(id);
  }, [session.token, logout]);

  // Logging out in one tab logs out the other tabs too
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === TOKEN_KEY && !e.newValue && session.token) logout();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [logout, session.token]);

  const value = useMemo(
    () => ({ ...session, isAuthenticated: Boolean(session.token), logoutNotice, login, logout }),
    [session, logoutNotice, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
