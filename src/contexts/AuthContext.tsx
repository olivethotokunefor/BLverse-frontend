import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { fetchCurrentUser, loginUser, logoutUser, registerUser, type AuthUser } from '../api/auth';

type AuthContextType = {
  user: AuthUser | null;
  loading: boolean;
  signUp: (email: string, password: string, username: string) => Promise<{ error: Error | null; message?: string }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      try {
        const current = await fetchCurrentUser();
        if (current) {
          setUser(current);
        } else {
          setUser(null);
        }
      } catch (err) {
        console.error('Failed to load current user', err);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    void init();
  }, []);

  const signUp = async (email: string, password: string, username: string) => {
    try {
      const result = await registerUser({ email, password, username });
      // Do not log the user in yet; they must verify email first
      return { error: null, message: result.message };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const data = await loginUser({ email, password });
      setUser({ _id: data._id, username: data.username, email: data.email, role: data.role });
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signOut = async () => {
    logoutUser();
    setUser(null);
  };

  const refreshProfile = async () => {
    try {
      const current = await fetchCurrentUser();
      setUser(current);
    } catch (error) {
      console.error('Failed to refresh user', error);
    }
  };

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