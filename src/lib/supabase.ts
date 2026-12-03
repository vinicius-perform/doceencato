import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Retrieve Supabase credentials from Vite environment or localStorage override
export function getSupabaseCredentials(): { url: string; anonKey: string; isConfigured: boolean } {
  const envUrl = import.meta.env.VITE_SUPABASE_URL || '';
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

  const storedConfig = localStorage.getItem('doce_encanto_supabase_config');
  let customUrl = '';
  let customKey = '';

  if (storedConfig) {
    try {
      const parsed = JSON.parse(storedConfig);
      customUrl = parsed.url || '';
      customKey = parsed.anonKey || '';
    } catch {
      // ignore
    }
  }

  const url = customUrl || envUrl;
  const anonKey = customKey || envKey;

  const isConfigured = Boolean(
    url &&
    anonKey &&
    url.startsWith('https://') &&
    !url.includes('seu-projeto.supabase.co') &&
    anonKey.length > 20
  );

  return { url, anonKey, isConfigured };
}

export function saveCustomSupabaseCredentials(url: string, anonKey: string) {
  localStorage.setItem(
    'doce_encanto_supabase_config',
    JSON.stringify({ url: url.trim(), anonKey: anonKey.trim() })
  );
  window.location.reload();
}

const { url, anonKey, isConfigured } = getSupabaseCredentials();

// Trava em memória por processo para evitar deadlock/timeout do NavigatorLock no Safari/iOS Privado
const inMemoryLocks = new Map<string, Promise<unknown>>();
async function safeAuthLock<R>(name: string, _acquireTimeout: number, fn: () => Promise<R>): Promise<R> {
  const prev = inMemoryLocks.get(name) || Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  const chained = prev.then(() => current);
  inMemoryLocks.set(name, chained);
  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (inMemoryLocks.get(name) === chained) {
      inMemoryLocks.delete(name);
    }
  }
}

// Dummy fallback client to prevent runtime crash if not yet configured, but marks isConfigured
export const supabase: SupabaseClient = createClient(
  isConfigured ? url : 'https://placeholder-doce-encanto.supabase.co',
  isConfigured ? anonKey : 'placeholder-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      lock: safeAuthLock,
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  }
);

export const isSupabaseConfigured = isConfigured;

// Connection health test
export async function testSupabaseConnection(): Promise<{ success: boolean; message: string }> {
  const creds = getSupabaseCredentials();
  if (!creds.isConfigured) {
    return {
      success: false,
      message: 'Credenciais do Supabase não configuradas.',
    };
  }

  try {
    const { error } = await supabase.from('settings').select('id').limit(1);
    if (error) {
      if (error.code === 'PGRST116' || error.message.includes('relation "public.settings" does not exist')) {
        return {
          success: false,
          message: 'Conectado ao Supabase, mas as tabelas ainda não foram criadas. Execute o script schema.sql no SQL Editor do Supabase.',
        };
      }
      return { success: false, message: `Erro ao conectar: ${error.message}` };
    }
    return { success: true, message: 'Conexão com o Supabase estabelecida com sucesso!' };
  } catch (err: any) {
    return { success: false, message: `Falha de rede ou configuração: ${err.message || 'Verifique sua conexão.'}` };
  }
}
