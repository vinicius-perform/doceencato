import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from './AuthContext';

interface SyncContextType {
  syncTick: number;
  lastSyncedAt: Date | null;
  realtimeConnected: boolean;
  triggerSync: (broadcastToOtherDevices?: boolean) => void;
}

const SyncContext = createContext<SyncContextType>({
  syncTick: 0,
  lastSyncedAt: null,
  realtimeConnected: false,
  triggerSync: () => {},
});

const SYNC_CHANNEL_NAME = 'doce-encanto-global-sync';
const POLLING_INTERVAL_MS = 5000;

export const SyncProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isOnline } = useAuth();
  const [syncTick, setSyncTick] = useState(0);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [realtimeConnected, setRealtimeConnected] = useState(false);

  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const debounceTimerRef = useRef<number | null>(null);
  const clientIdRef = useRef<string>(`client-${Math.random().toString(36).slice(2, 10)}`);

  const bumpSyncTick = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      setSyncTick((prev) => prev + 1);
      setLastSyncedAt(new Date());
      debounceTimerRef.current = null;
    }, 200);
  }, []);

  const triggerSync = useCallback(
    (broadcastToOtherDevices: boolean = true) => {
      setSyncTick((prev) => prev + 1);
      setLastSyncedAt(new Date());

      if (broadcastToOtherDevices && isSupabaseConfigured && channelRef.current) {
        channelRef.current
          .send({
            type: 'broadcast',
            event: 'data-changed',
            payload: { sender: clientIdRef.current, ts: Date.now() },
          })
          .catch(() => {
            // Ignora falha pontual de broadcast; polling e postgres_changes garantem consistência
          });
      }
    },
    []
  );

  // 1. Supabase Realtime (postgres_changes + broadcast)
  useEffect(() => {
    if (!isSupabaseConfigured || !user) {
      setRealtimeConnected(false);
      return;
    }

    const channel = supabase
      .channel(SYNC_CHANNEL_NAME, {
        config: {
          broadcast: { self: false },
        },
      })
      .on(
        'postgres_changes',
        { event: '*', schema: 'public' },
        () => {
          bumpSyncTick();
        }
      )
      .on('broadcast', { event: 'data-changed' }, (msg) => {
        if (msg?.payload?.sender !== clientIdRef.current) {
          bumpSyncTick();
        }
      })
      .subscribe((status) => {
        setRealtimeConnected(status === 'SUBSCRIBED');
      });

    channelRef.current = channel;
    setLastSyncedAt(new Date());

    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      channelRef.current = null;
      setRealtimeConnected(false);
      supabase.removeChannel(channel);
    };
  }, [user?.id, bumpSyncTick]);

  // 2. Sincronização ao voltar para a aba/app (celular/desktop) ou recuperar rede
  useEffect(() => {
    if (!isSupabaseConfigured || !user) return;

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        bumpSyncTick();
      }
    };

    const handleOnline = () => {
      bumpSyncTick();
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    window.addEventListener('pageshow', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      window.removeEventListener('pageshow', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('online', handleOnline);
    };
  }, [user?.id, bumpSyncTick]);

  // 3. Polling leve de garantia enquanto o app estiver visível e online
  useEffect(() => {
    if (!isSupabaseConfigured || !user || !isOnline) return;

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        setSyncTick((prev) => prev + 1);
        setLastSyncedAt(new Date());
      }
    }, POLLING_INTERVAL_MS);

    return () => window.clearInterval(interval);
  }, [user?.id, isOnline]);

  return (
    <SyncContext.Provider
      value={{
        syncTick,
        lastSyncedAt,
        realtimeConnected,
        triggerSync,
      }}
    >
      {children}
    </SyncContext.Provider>
  );
};

export const useSync = () => useContext(SyncContext);
