import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, friendlyError } from '../api/client';
import type { User } from '../api/types';

const TOKEN_KEY = 'tp.auth.v1';

export type AuthStatus = 'restoring' | 'guest' | 'authed';

interface StoredAuth {
  token: string;
  user: User;
}

interface AuthContextValue {
  status: AuthStatus;
  token: string | null;
  user: User | null;
  /** Set when the session could not be validated because the server is unreachable. */
  offline: boolean;
  login: (phone: string, password: string) => Promise<void>;
  register: (phone: string, password: string, confirm: string) => Promise<void>;
  logout: () => Promise<void>;
  /** Re-fetch /api/users/me and update the cached user. */
  refresh: () => Promise<User | null>;
  setUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function readStored(): Promise<StoredAuth | null> {
  try {
    const raw = await AsyncStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAuth;
    if (!parsed?.token || !parsed?.user) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function writeStored(data: StoredAuth): Promise<void> {
  await AsyncStorage.setItem(TOKEN_KEY, JSON.stringify(data));
}

async function clearStored(): Promise<void> {
  await AsyncStorage.removeItem(TOKEN_KEY);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('restoring');
  const [token, setToken] = useState<string | null>(null);
  const [user, setUserState] = useState<User | null>(null);
  const [offline, setOffline] = useState(false);

  // Restore the session on launch.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const stored = await readStored();
      if (cancelled) return;
      if (!stored) {
        setStatus('guest');
        return;
      }
      setToken(stored.token);
      setUserState(stored.user);
      setStatus('authed');
      try {
        const res = await api.me(stored.token);
        if (cancelled) return;
        setUserState(res.user);
        await writeStored({ token: stored.token, user: res.user });
        setOffline(false);
      } catch (e: any) {
        if (cancelled) return;
        if (e?.code === 'NETWORK' || e?.code === 'TIMEOUT') {
          // Server unreachable — keep the cached session so the demo can still
          // show the UI (with a clear "offline" indicator).
          setOffline(true);
        } else if (e?.status === 401 || e?.status === 403) {
          await clearStored();
          setToken(null);
          setUserState(null);
          setStatus('guest');
        }
        // Other errors (5xx etc.): keep the session, retry on next refresh.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (phone: string, password: string) => {
    const res = await api.login(phone, password);
    const stored = { token: res.token, user: res.user };
    await writeStored(stored);
    setToken(res.token);
    setUserState(res.user);
    setOffline(false);
    setStatus('authed');
  }, []);

  const register = useCallback(
    async (phone: string, password: string, confirm: string) => {
      await api.register(phone, password, confirm);
      // Backend does not return a token on register — log in right away.
      await login(phone, password);
    },
    [login]
  );

  const logout = useCallback(async () => {
    const current = token;
    try {
      if (current) await api.logout(current);
    } catch {
      // Logging out locally is enough even if the network call fails.
    }
    await clearStored();
    setToken(null);
    setUserState(null);
    setOffline(false);
    setStatus('guest');
  }, [token]);

  const refresh = useCallback(async (): Promise<User | null> => {
    if (!token) return null;
    try {
      const res = await api.me(token);
      setUserState(res.user);
      await writeStored({ token, user: res.user });
      setOffline(false);
      return res.user;
    } catch (e: any) {
      if (e?.code === 'NETWORK' || e?.code === 'TIMEOUT') setOffline(true);
      throw e;
    }
  }, [token]);

  const setUser = useCallback((next: User) => {
    setUserState(next);
    if (token) {
      void writeStored({ token, user: next });
    }
  }, [token]);

  const value = useMemo<AuthContextValue>(
    () => ({ status, token, user, offline, login, register, logout, refresh, setUser }),
    [status, token, user, offline, login, register, logout, refresh, setUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export { friendlyError };
