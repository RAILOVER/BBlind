import { create } from 'zustand';
import type { Session } from '@supabase/supabase-js';
import { hasSupabaseConfig, supabase } from '@/lib/supabase';

interface SessionState {
  session: Session | null;
  userId: string | null;
  loading: boolean;
  ready: boolean;
  error: string | null;
  initialize: () => Promise<void>;
  setSession: (session: Session | null) => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  session: null,
  userId: null,
  loading: false,
  ready: false,
  error: null,
  initialize: async () => {
    set({ loading: true, error: null });
    try {
      if (!hasSupabaseConfig) throw new Error('supabase_config_missing');
      const { data: current, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;

      let session = current.session;
      if (!session) {
        const { data, error } = await supabase.auth.signInAnonymously();
        if (error) throw error;
        session = data.session;
      }
      if (!session) throw new Error('anonymous_sign_in_failed');
      set({ session, userId: session.user.id });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'session_bootstrap_failed' });
    } finally {
      set({ loading: false, ready: true });
    }
  },
  setSession: (session) => set({ session, userId: session?.user.id ?? null }),
}));
