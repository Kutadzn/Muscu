import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { demoData } from './demo';
import { heads, loadAll, saveProgram as remoteSave, type ProgramPatch } from './remote';
import { authErrorMessage, supabase, supabaseConfigured } from './supabase';
import type { DashData } from './types';

type Status = 'loading' | 'signed-out' | 'ready' | 'error' | 'unconfigured';

interface DataContext {
  status: Status;
  data: DashData | null;
  error: string | null;
  email: string | null;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  reload: () => Promise<void>;
  saveProgram: (patch: ProgramPatch) => Promise<void>;
}

const Ctx = createContext<DataContext | null>(null);

/**
 * Donnees de demonstration : en developpement sans compte configure, ou avec
 * `?demo` dans l'adresse. Jamais en production : un site en ligne sans compte
 * n'affiche pas de faux chiffres.
 */
const DEMO = import.meta.env.DEV && (!supabaseConfigured || new URLSearchParams(location.search).has('demo'));

export function DataProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>(DEMO ? 'ready' : supabaseConfigured ? 'loading' : 'unconfigured');
  const [data, setData] = useState<DashData | null>(() => (DEMO ? demoData() : null));
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(DEMO ? 'démo' : null);
  const loading = useRef(false);
  const seenRef = useRef<DashData['seen'] | null>(null);
  useEffect(() => {
    seenRef.current = data?.seen ?? null;
  }, [data]);

  const reload = useCallback(async () => {
    if (DEMO || !supabaseConfigured || loading.current) return;
    loading.current = true;
    try {
      const next = await loadAll();
      setData(next);
      setStatus('ready');
      setError(null);
    } catch (e) {
      // Supabase renvoie des objets d'erreur, pas toujours des Error.
      const msg =
        e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e);
      // Session perimee (jeton expire, compte deconnecte ailleurs) : retour a la connexion.
      if (/jwt|token|401|unauthori|not authenticated/i.test(msg) || (e as { code?: string } | null)?.code === 'PGRST301') {
        await supabase().auth.signOut({ scope: 'local' }).catch(() => {});
        setData(null);
        setStatus('signed-out');
        return;
      }
      setError(msg);
      setStatus((s) => (s === 'ready' ? s : 'error'));
    } finally {
      loading.current = false;
    }
  }, []);

  useEffect(() => {
    if (DEMO || !supabaseConfigured) return;
    const auth = supabase().auth;
    void auth.getSession().then(({ data: { session } }) => {
      setEmail(session?.user.email ?? null);
      if (session) void reload();
      else setStatus('signed-out');
    });
    const { data: sub } = auth.onAuthStateChange((event, session) => {
      setEmail(session?.user.email ?? null);
      if (event === 'SIGNED_OUT') {
        setData(null);
        setStatus('signed-out');
      }
    });
    // Retour sur l'onglet : on relit, le telephone a pu envoyer une seance.
    const onFocus = () => {
      if (document.visibilityState === 'visible') void reload();
    };
    document.addEventListener('visibilitychange', onFocus);

    // En direct : toutes les 20 s, onglet visible, un coup d'oeil aux dates
    // d'ecriture. Le telephone a envoye quelque chose : on relit.
    const poll = window.setInterval(() => {
      const seen = seenRef.current;
      if (document.visibilityState !== 'visible' || !seen) return;
      void heads()
        .then((h) => {
          if ((h.muscu ?? null) !== seen.muscu || (h.sante ?? null) !== seen.sante) void reload();
        })
        .catch(() => {
          /* hors ligne : on reessaiera au prochain tour */
        });
    }, 20_000);
    return () => {
      sub.subscription.unsubscribe();
      document.removeEventListener('visibilitychange', onFocus);
      window.clearInterval(poll);
    };
  }, [reload]);

  const signIn = useCallback(
    async (mail: string, password: string) => {
      try {
        const { error: e } = await supabase().auth.signInWithPassword({ email: mail, password });
        if (e) return authErrorMessage(e);
        setStatus('loading');
        await reload();
        return null;
      } catch (e) {
        return authErrorMessage(e);
      }
    },
    [reload],
  );

  const signOut = useCallback(async () => {
    if (DEMO) return;
    await supabase().auth.signOut();
  }, []);

  const saveProgram = useCallback(
    async (patch: ProgramPatch) => {
      if (!data) return;
      if (DEMO) {
        setData({ ...data, muscu: { ...data.muscu, routines: patch.routines, folders: patch.folders } });
        return;
      }
      const updatedAt = await remoteSave(patch, data.seen.muscu ?? '');
      setData({
        ...data,
        muscu: { ...data.muscu, routines: patch.routines, folders: patch.folders },
        seen: { ...data.seen, muscu: updatedAt },
      });
    },
    [data],
  );

  const value = useMemo(
    () => ({ status, data, error, email, signIn, signOut, reload, saveProgram }),
    [status, data, error, email, signIn, signOut, reload, saveProgram],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useData(): DataContext {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useData hors de DataProvider');
  return ctx;
}

/** Les donnees, une fois chargees : les pages ne s'affichent qu'apres. */
export function useDash(): DashData {
  const { data } = useData();
  if (!data) throw new Error('Données pas encore chargées');
  return data;
}
