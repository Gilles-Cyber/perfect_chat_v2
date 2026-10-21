import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase, supabaseUrl, supabaseAnonKey } from '../../lib/supabase';
import { toast } from 'sonner';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  loading: true,
  signOut: async () => {},
});

const updatePresence = async (userId: string, isOnline: boolean) => {
  try {
    await supabase
      .from('profiles')
      .update({ is_online: isOnline, last_seen: new Date().toISOString() })
      .eq('id', userId);
  } catch (err) {
    console.error('Error updating presence:', err);
  }
};

// Used while the page is being closed: a keepalive request survives the unload,
// a regular supabase-js call would be cancelled.
const markOfflineOnUnload = (session: Session) => {
  if (!supabaseUrl || !supabaseAnonKey) return;
  fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${session.user.id}`, {
    method: 'PATCH',
    keepalive: true,
    headers: {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${session.access_token}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({ is_online: false, last_seen: new Date().toISOString() }),
  }).catch(() => {});
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error) {
        console.error('Error getting session:', error);
      }
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Presence: online while the app is visible, offline when hidden or closed
  useEffect(() => {
    if (!session) return;
    const userId = session.user.id;
    updatePresence(userId, true);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') updatePresence(userId, true);
      else markOfflineOnUnload(session);
    };
    const onPageHide = () => markOfflineOnUnload(session);

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [session?.user.id, session?.access_token]);

  const signOut = async () => {
    try {
      if (user) await updatePresence(user.id, false);
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      toast.success('Signed out successfully');
    } catch (error: any) {
      toast.error('Error signing out', { description: error.message });
    }
  };

  const value = {
    user,
    session,
    loading,
    signOut,
  };

  return <AuthContext.Provider value={value}>{!loading && children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
