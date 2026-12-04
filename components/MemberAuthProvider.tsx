'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@/utils/supabase/client';

interface MemberAuthContextValue {
  user: User | null;
  loading: boolean;
  error: string | null;
}

const MemberAuthContext = createContext<MemberAuthContextValue | null>(null);

export function MemberAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
      setError(null);
    });

    void supabase.auth
      .getUser()
      .then(({ data, error: authError }) => {
        if (!active) return;
        if (authError) {
          setUser(null);
          setError(
            authError.name === 'AuthSessionMissingError'
              ? null
              : `Không thể kiểm tra phiên đăng nhập: ${authError.message}`
          );
        } else {
          setUser(data.user);
          setError(null);
        }
        setLoading(false);
      })
      .catch((authError: unknown) => {
        if (!active) return;
        setUser(null);
        setError(
          authError instanceof Error
            ? `Không thể kiểm tra phiên đăng nhập: ${authError.message}`
            : 'Không thể kiểm tra phiên đăng nhập.'
        );
        setLoading(false);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <MemberAuthContext.Provider value={{ user, loading, error }}>
      {children}
    </MemberAuthContext.Provider>
  );
}

export function useMemberAuth() {
  const context = useContext(MemberAuthContext);
  if (!context) {
    throw new Error('useMemberAuth must be used within MemberAuthProvider.');
  }
  return context;
}
