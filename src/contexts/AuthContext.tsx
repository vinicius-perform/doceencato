import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { UserProfile, UserRole } from '../types';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  role: UserRole | null;
  session: Session | null;
  loading: boolean;
  isOnline: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
  refreshProfile: () => Promise<void>;
  hasRole: (allowedRoles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);

  // Monitor network connectivity
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const buildFallbackProfile = (userId: string, email?: string, metadata?: Record<string, any>): UserProfile => {
    const cleanEmail = (email || '').trim().toLowerCase();
    const metaRole = metadata?.role as UserRole | undefined;
    const isLivia =
      metaRole === 'papelaria' ||
      cleanEmail.includes('livia') ||
      cleanEmail.includes('papelaria');
    const isNathalia =
      !isLivia &&
      (metaRole === 'admin' ||
        cleanEmail.includes('nathalia') ||
        cleanEmail.includes('leite') ||
        cleanEmail.includes('admin') ||
        cleanEmail.includes('confeitaria'));

    const resolvedRole: UserRole = metaRole || (isLivia ? 'papelaria' : 'admin');
    const resolvedName =
      metadata?.full_name ||
      (isNathalia
        ? 'Nathalia Leite (Confeiteira & Admin)'
        : isLivia
        ? 'Lívia (Papelaria & Topos)'
        : cleanEmail.split('@')[0] || 'Usuário');

    return {
      id: userId,
      email: cleanEmail,
      full_name: resolvedName,
      role: resolvedRole,
      is_active: true,
    };
  };

  const fetchProfile = async (userId: string, email?: string, metadata?: Record<string, any>) => {
    const fallback = buildFallbackProfile(userId, email, metadata);
    // Garante perfil imediato antes mesmo da resposta do banco para nunca exibir "Convidado"
    setProfile((prev) => (prev?.id === userId ? prev : fallback));

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (!error && data) {
        setProfile(data as UserProfile);
        return;
      }

      const { data: created, error: createError } = await supabase
        .from('profiles')
        .upsert(fallback, { onConflict: 'id' })
        .select()
        .single();

      if (!createError && created) {
        setProfile(created as UserProfile);
      } else {
        setProfile((prev) => prev || fallback);
      }
    } catch (err) {
      console.error('Erro ao buscar perfil do usuário:', err);
      setProfile((prev) => prev || fallback);
    }
  };

  useEffect(() => {
    if (!isSupabaseConfigured) {
      // Check if there is a saved local session in localStorage
      try {
        const saved = localStorage.getItem('doce_encanto_active_user');
        if (saved) {
          const parsed = JSON.parse(saved) as UserProfile;
          setProfile(parsed);
          setUser({ id: parsed.id, email: parsed.email } as User);
        }
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
      return;
    }

    // Limpa eventuais sessões locais antigas para garantir sessão real do Supabase Auth
    localStorage.removeItem('doce_encanto_active_user');

    let isMounted = true;

    // 1. Check active Supabase session (sem chamar supabase.from dentro do lock de auth)
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!isMounted) return;
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        setProfile((prev) =>
          prev?.id === session.user.id
            ? prev
            : buildFallbackProfile(session.user.id, session.user.email, session.user.user_metadata)
        );
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    // 2. Listener de mudanças de autenticação (NUNCA fazer await supabase.from aqui para evitar deadlock no Supabase JS v2)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return;
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        setProfile((prev) =>
          prev?.id === session.user.id
            ? prev
            : buildFallbackProfile(session.user.id, session.user.email, session.user.user_metadata)
        );
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // 3. Sincroniza o perfil completo na tabela public.profiles fora do callback/lock de Auth
  useEffect(() => {
    if (!isSupabaseConfigured || !user?.id) return;
    const timer = window.setTimeout(() => {
      fetchProfile(user.id, user.email, user.user_metadata);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [user?.id]);

  const login = async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      return { success: false, error: 'Por favor, informe seu e-mail de acesso.' };
    }

    if (!password) {
      return { success: false, error: 'Por favor, informe sua senha de acesso.' };
    }

    // 1. Se Supabase estiver conectado na nuvem, autentica no Supabase Auth
    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) {
          return {
            success: false,
            error:
              error.message === 'Invalid login credentials'
                ? 'E-mail ou senha inválidos.'
                : error.message,
          };
        }

        if (data.user) {
          setSession(data.session);
          setUser(data.user);
          setProfile(buildFallbackProfile(data.user.id, data.user.email, data.user.user_metadata));
        }

        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message || 'Erro inesperado no login.' };
      }
    }

    // 2. Fallback apenas quando Supabase não está configurado (modo offline local)
    const isNathaliaOrAdmin =
      cleanEmail.includes('nathalia') ||
      cleanEmail.includes('leite') ||
      cleanEmail.includes('admin') ||
      cleanEmail.includes('confeitaria');

    const isLiviaOrPapelaria =
      cleanEmail.includes('livia') ||
      cleanEmail.includes('papelaria');

    const detectedRole: UserRole = isLiviaOrPapelaria ? 'papelaria' : 'admin';

    const fullName = isNathaliaOrAdmin
      ? 'Nathalia Leite (Confeiteira & Admin)'
      : isLiviaOrPapelaria
      ? 'Lívia (Papelaria & Topos)'
      : cleanEmail.split('@')[0];

    const targetProfile: UserProfile = {
      id: 'user-' + Date.now(),
      email: cleanEmail,
      full_name: fullName,
      role: detectedRole,
      is_active: true,
    };

    setUser({ id: targetProfile.id, email: targetProfile.email } as User);
    setProfile(targetProfile);
    localStorage.setItem('doce_encanto_active_user', JSON.stringify(targetProfile));
    return { success: true };
  };

  const logout = async () => {
    if (isSupabaseConfigured) {
      try {
        await supabase.auth.signOut();
      } catch (e) {
        console.error(e);
      }
    }
    localStorage.removeItem('doce_encanto_active_user');
    setUser(null);
    setProfile(null);
    setSession(null);
  };

  const resetPassword = async (email: string) => {
    if (!isSupabaseConfigured) {
      return {
        success: true,
        error: undefined,
      };
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Falha ao solicitar recuperação.' };
    }
  };

  const refreshProfile = async () => {
    if (user && isSupabaseConfigured) {
      await fetchProfile(user.id, user.email);
    }
  };

  const hasRole = (allowedRoles: UserRole[]) => {
    if (!profile) return false;
    if (profile.role === 'admin') return true; // Admin has full access
    return allowedRoles.includes(profile.role);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        role: profile?.role ?? null,
        session,
        loading,
        isOnline,
        login,
        logout,
        resetPassword,
        refreshProfile,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser utilizado dentro de AuthProvider');
  }
  return context;
};
