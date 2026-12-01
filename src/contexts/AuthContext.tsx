import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { UserProfile, UserRole } from '../types';

export interface InternalCredential {
  email: string;
  aliases: string[];
  password: string;
  full_name: string;
  role: UserRole;
  description: string;
}

export const INTERNAL_CREDENTIALS: InternalCredential[] = [
  {
    email: 'nathalia@doceencanto.com.br',
    aliases: ['admin@doceencanto.com.br', 'confeitaria@doceencanto.com.br'],
    password: '123456',
    full_name: 'Nathalia Leite (Confeiteira & Admin)',
    role: 'admin',
    description: 'Acesso completo a todas as áreas: produção, bolos, comandas, financeiro, relatórios, catálogo e configurações',
  },
  {
    email: 'livia@doceencanto.com.br',
    aliases: ['papelaria@doceencanto.com.br'],
    password: '123456',
    full_name: 'Lívia (Papelaria & Topos)',
    role: 'papelaria',
    description: 'Acesso focado na produção de papelaria: Kanban exclusivo, topos 3D, fotos de referência do modelo do bolo, checklist de etapas e envio à cozinha',
  },
];

export const DEMO_USERS: Record<string, UserProfile> = {
  'nathalia@doceencanto.com.br': {
    id: '00000000-0000-0000-0000-000000000001',
    email: 'nathalia@doceencanto.com.br',
    full_name: 'Nathalia Leite (Confeiteira & Admin)',
    role: 'admin',
    is_active: true,
  },
  'admin@doceencanto.com.br': {
    id: '00000000-0000-0000-0000-000000000001',
    email: 'admin@doceencanto.com.br',
    full_name: 'Nathalia Leite (Confeiteira & Admin)',
    role: 'admin',
    is_active: true,
  },
  'confeitaria@doceencanto.com.br': {
    id: '00000000-0000-0000-0000-000000000001',
    email: 'confeitaria@doceencanto.com.br',
    full_name: 'Nathalia Leite (Confeiteira & Admin)',
    role: 'admin',
    is_active: true,
  },
  'livia@doceencanto.com.br': {
    id: '00000000-0000-0000-0000-000000000003',
    email: 'livia@doceencanto.com.br',
    full_name: 'Lívia (Papelaria & Topos)',
    role: 'papelaria',
    is_active: true,
  },
  'papelaria@doceencanto.com.br': {
    id: '00000000-0000-0000-0000-000000000003',
    email: 'papelaria@doceencanto.com.br',
    full_name: 'Lívia (Papelaria & Topos)',
    role: 'papelaria',
    is_active: true,
  },
};

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  role: UserRole | null;
  session: Session | null;
  loading: boolean;
  isOnline: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  switchAccount: (roleOrEmail: string) => void;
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

  const fetchProfile = async (userId: string, email?: string) => {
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

      const cleanEmail = (email || '').toLowerCase();
      const isNathalia =
        cleanEmail.includes('nathalia') ||
        cleanEmail.includes('leite') ||
        cleanEmail.includes('admin') ||
        cleanEmail.includes('confeitaria');
      const isLivia = cleanEmail.includes('livia') || cleanEmail.includes('papelaria');

      const newProfile: UserProfile = {
        id: userId,
        email: cleanEmail,
        full_name: isNathalia
          ? 'Nathalia Leite (Confeiteira & Admin)'
          : isLivia
          ? 'Lívia (Papelaria & Topos)'
          : cleanEmail.split('@')[0] || 'Usuário',
        role: isLivia ? 'papelaria' : 'admin',
        is_active: true,
      };

      const { data: created, error: createError } = await supabase
        .from('profiles')
        .upsert(newProfile, { onConflict: 'id' })
        .select()
        .single();

      if (!createError && created) {
        setProfile(created as UserProfile);
      } else {
        // Fallback local em memória caso o insert em profiles ainda falhe por RLS
        setProfile(newProfile);
      }
    } catch (err) {
      console.error('Erro ao buscar perfil do usuário:', err);
    }
  };

  useEffect(() => {
    if (!isSupabaseConfigured) {
      // Check if there is a saved demo session in localStorage
      try {
        const saved = localStorage.getItem('doce_encanto_active_user');
        if (saved) {
          const parsed = JSON.parse(saved) as UserProfile;
          setProfile(parsed);
          setUser({ id: parsed.id, email: parsed.email } as User);
        } else {
          // Default to Nathalia Leite (Confeiteira & Admin)
          const defaultAdmin = DEMO_USERS['nathalia@doceencanto.com.br'];
          setProfile(defaultAdmin);
          setUser({ id: defaultAdmin.id, email: defaultAdmin.email } as User);
          localStorage.setItem('doce_encanto_active_user', JSON.stringify(defaultAdmin));
        }
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
      return;
    }

    // Limpa eventuais sessões locais antigas para garantir sessão real do Supabase Auth
    localStorage.removeItem('doce_encanto_active_user');

    // Check active Supabase session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id, session.user.email);
      }
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id, session.user.email);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      return { success: false, error: 'Por favor, informe seu e-mail de acesso.' };
    }

    if (!password) {
      return { success: false, error: 'Por favor, informe sua senha de acesso.' };
    }

    const matchedCred = INTERNAL_CREDENTIALS.find(
      (c) => c.email.toLowerCase() === cleanEmail || c.aliases.map((a) => a.toLowerCase()).includes(cleanEmail)
    );

    // 1. Se Supabase estiver conectado na nuvem, autentica de verdade no Supabase Auth
    if (isSupabaseConfigured) {
      const authEmail = matchedCred ? matchedCred.email : cleanEmail;
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: authEmail,
          password,
        });

        if (error) {
          return {
            success: false,
            error:
              error.message === 'Invalid login credentials'
                ? 'E-mail ou senha inválidos no Supabase Auth.'
                : error.message,
          };
        }

        if (data.user) {
          setSession(data.session);
          setUser(data.user);
          await fetchProfile(data.user.id, data.user.email);
        }

        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message || 'Erro inesperado no login.' };
      }
    }

    // 2. Modo offline/local sem Supabase configurado
    if (matchedCred) {
      const targetProfile: UserProfile = {
        id: matchedCred.role === 'admin' ? '00000000-0000-0000-0000-000000000001' : '00000000-0000-0000-0000-000000000003',
        email: matchedCred.email,
        full_name: matchedCred.full_name,
        role: matchedCred.role,
        is_active: true,
      };

      setUser({ id: targetProfile.id, email: targetProfile.email } as User);
      setProfile(targetProfile);
      localStorage.setItem('doce_encanto_active_user', JSON.stringify(targetProfile));
      return { success: true };
    }

    // 3. Fallback inteligente para e-mails personalizados apenas offline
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

  const switchAccount = async (roleOrEmail: string) => {
    const clean = roleOrEmail.trim().toLowerCase();
    const isPapelaria = clean === 'papelaria' || clean.includes('livia');
    const targetEmail = isPapelaria ? 'livia@doceencanto.com.br' : 'nathalia@doceencanto.com.br';

    if (isSupabaseConfigured) {
      const cred = INTERNAL_CREDENTIALS.find((c) => c.email === targetEmail);
      if (cred) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cred.email,
          password: cred.password,
        });
        if (!error && data.user) {
          setSession(data.session);
          setUser(data.user);
          await fetchProfile(data.user.id, data.user.email);
          return;
        }
      }
      // Se a senha no Supabase for diferente da padrão, sai para a tela de login
      await logout();
      return;
    }

    let targetProfile: UserProfile | undefined;

    if (DEMO_USERS[clean]) {
      targetProfile = DEMO_USERS[clean];
    } else if (clean === 'admin' || clean === 'confeitaria' || clean.includes('nathalia')) {
      targetProfile = DEMO_USERS['nathalia@doceencanto.com.br'];
    } else if (isPapelaria) {
      targetProfile = DEMO_USERS['livia@doceencanto.com.br'];
    }

    if (targetProfile) {
      setUser({ id: targetProfile.id, email: targetProfile.email } as User);
      setProfile(targetProfile);
      localStorage.setItem('doce_encanto_active_user', JSON.stringify(targetProfile));
    }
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
        switchAccount,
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
