import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { fetchCurrentUser, loginUser, logoutUser, registerUser, type AuthUser } from '../api/auth';

type AuthContextType = {
  user: AuthUser | null;
  loading: boolean;
  signUp: (
    email: string,
    password: string,
    username: string
  ) => Promise<{ error: Error | null; message?: string; requiresVerification?: boolean }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('blverse_token') : null;
      const cached = typeof window !== 'undefined' ? localStorage.getItem('blverse_user') : null;
      if (token && cached) return JSON.parse(cached) as AuthUser;
      return null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      try {
        const current = await fetchCurrentUser();
        if (current) {
          setUser(current);
          try { localStorage.setItem('blverse_user', JSON.stringify(current)); } catch {}
        } else {
          setUser(null);
          try { localStorage.removeItem('blverse_user'); } catch {}
        }
      } catch (err) {
        console.error('Failed to load current user', err);
        setUser(null);
        try { localStorage.removeItem('blverse_user'); } catch {}
      } finally {
        setLoading(false);
      }
    };
    void init();
  }, []);

  const signUp = async (email: string, password: string, username: string) => {
    try {
      const data = await registerUser({ email, password, username });
      if (data.requiresVerification || !data.token || !data._id) {
        return {
          error: null,
          requiresVerification: true,
          message: data.message,
        };
      }
      const u: AuthUser = {
        _id: data._id,
        username: data.username || username,
        email: data.email || email,
        role: data.role || 'user',
        onboardingCompleted: data.onboardingCompleted,
        preferences: data.preferences,
      };
      setUser(u);
      try { localStorage.setItem('blverse_user', JSON.stringify(u)); } catch {}
      return { error: null, requiresVerification: false, message: data.message };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const data = await loginUser({ email, password });
      const u: AuthUser = {
        _id: data._id,
        username: data.username,
        email: data.email,
        role: data.role,
        onboardingCompleted: data.onboardingCompleted,
        preferences: data.preferences,
      };
      setUser(u);
      try { localStorage.setItem('blverse_user', JSON.stringify(u)); } catch {}
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signOut = async () => {
    logoutUser();
    setUser(null);
    try { localStorage.removeItem('blverse_user'); } catch {}
  };

  const refreshProfile = useCallback(async () => {
    try {
      const current = await fetchCurrentUser();
      setUser(current);
      if (current) {
        try { localStorage.setItem('blverse_user', JSON.stringify(current)); } catch {}
      } else {
        try { localStorage.removeItem('blverse_user'); } catch {}
      }
    } catch (error) {
      console.error('Failed to refresh user', error);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, signUp, signIn, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
