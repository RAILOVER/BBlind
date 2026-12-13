import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useProfileStore } from './profile';
import { useSessionStore } from './session';
import { useSkinsStore } from './skins';

const SessionReadyContext = createContext(false);

export function SessionProvider({ children }: React.PropsWithChildren) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    let subscription: { unsubscribe: () => void } | null = null;

    const bootstrap = async () => {
      await useSessionStore.getState().initialize();
      const userId = useSessionStore.getState().userId;
      if (userId) {
        try {
          await Promise.all([
            useProfileStore.getState().load(userId),
            useSkinsStore.getState().load(userId),
          ]);
        } catch {
          useProfileStore.setState({ loading: false });
          useSkinsStore.setState({ loading: false });
        }
      }
      if (!mounted) return;

      const auth = supabase.auth.onAuthStateChange((_event, session) => {
        const previousUserId = useSessionStore.getState().userId;
        useSessionStore.getState().setSession(session);
        if (!session) {
          useProfileStore.getState().clear();
          useSkinsStore.getState().clear();
          setTimeout(() => {
            if (mounted) void useSessionStore.getState().initialize();
          }, 0);
        } else if (previousUserId !== session.user.id) {
          setTimeout(() => {
            if (!mounted) return;
            void Promise.all([
              useProfileStore.getState().load(session.user.id),
              useSkinsStore.getState().load(session.user.id),
            ]).catch(() => undefined);
          }, 0);
        }
      });
      subscription = auth.data.subscription;
      setReady(true);
    };

    void bootstrap();
    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  return <SessionReadyContext.Provider value={ready}>{children}</SessionReadyContext.Provider>;
}

export function useSessionReady() {
  return useContext(SessionReadyContext);
}
