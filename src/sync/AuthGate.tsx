/**
 * Porte d'entree : rien de l'app ne s'affiche sans compte connecte.
 *
 * Une fois connecte, on aligne d'abord l'appareil sur le compte AVANT
 * d'afficher la moindre section : un ecran monte sur des donnees perimees
 * pourrait sinon ecrire par-dessus la version la plus recente.
 *
 * Hors ligne, la session gardee sur l'appareil suffit : l'app s'ouvre avec
 * ses donnees locales et rattrape le compte au retour du reseau.
 */

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Banner, Button, cx } from '@/ui/primitives';
import {
  connect,
  flushPending,
  installWriteHooks,
  resolveConflict,
  syncAll,
  useSync,
} from './engine';
import { SECTION_LABELS, type SectionId } from './sections';
import { authErrorMessage, syncConfigured } from './config';

/** Le client Supabase arrive a part : il pese plus que tout l'ecran Seance. */
const loadClient = () => import('./supabase');

type Phase = 'checking' | 'login' | 'syncing' | 'ready';

/** Delai max avant d'ouvrir l'app malgre un reseau lent : les donnees locales suffisent. */
const FIRST_SYNC_TIMEOUT_MS = 6000;

export default function AuthGate({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>(syncConfigured ? 'checking' : 'ready');
  const conflicts = useSync((s) => s.conflicts);
  const mounted = useRef(false);

  useEffect(() => {
    if (!syncConfigured) return;
    installWriteHooks();
    let unsubscribe = (): void => {};
    let cancelled = false;

    const start = async (): Promise<void> => {
      setPhase('syncing');
      const { supabaseRemote } = await loadClient();
      connect(supabaseRemote);
      const first = syncAll();
      const timedOut = await Promise.race([
        first.then(() => false),
        new Promise<boolean>((r) => window.setTimeout(() => r(true), FIRST_SYNC_TIMEOUT_MS)),
      ]);
      setPhase('ready');
      mounted.current = true;
      // Reseau lent : la synchro a fini APRES l'ouverture. Si elle a ecrit une
      // version venue du compte, l'ecran affiche est perime.
      if (timedOut && (await first)) window.location.reload();
    };

    void loadClient().then(async ({ supabase }) => {
      if (cancelled) return;
      const auth = supabase().auth;
      const { data } = await auth.getSession();
      if (data.session) void start();
      else setPhase('login');

      const { data: sub } = auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_OUT') {
          connect(null);
          mounted.current = false;
          setPhase('login');
        }
      });
      unsubscribe = () => sub.subscription.unsubscribe();
    });

    // Retour dans l'app : le compte a peut-etre bouge sur un autre appareil.
    // Depart en arriere-plan : on envoie tout de suite ce qui attend.
    const onVisibility = (): void => {
      if (document.visibilityState === 'hidden') {
        flushPending();
        return;
      }
      if (!mounted.current) return;
      void syncAll().then((restored) => {
        if (restored) window.location.reload();
      });
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onVisibility);

    return () => {
      cancelled = true;
      unsubscribe();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onVisibility);
    };
  }, []);

  if (phase === 'checking' || phase === 'syncing') return <Splash label={phase === 'syncing' ? 'Synchronisation…' : ''} />;
  if (phase === 'login') return <LoginScreen />;
  if (conflicts.length > 0) return <ConflictScreen sections={conflicts} reloadAfter={mounted.current} />;
  return <>{children}</>;
}

function Splash({ label }: { label: string }) {
  return (
    <div className="flex h-[var(--vh)] flex-col items-center justify-center gap-2 bg-white">
      <p className="font-display text-[20px] font-extrabold tracking-[-0.03em]">Muscu</p>
      <p className="h-5 text-[13px] text-ink-3" aria-live="polite">
        {label}
      </p>
    </div>
  );
}

/* --------------------------------------------------------------------------- */

function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const { supabase } = await loadClient();
      const { error: err } = await supabase().auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (err) throw err;
      // Connexion reussie : on repart du debut, porte comprise, sur une page neuve.
      window.location.reload();
    } catch (err) {
      setError(authErrorMessage(err));
      setBusy(false);
    }
  };

  const field =
    'w-full rounded-xl bg-alt px-4 py-3.5 text-[16px] text-ink outline-none transition-shadow focus:ring-2 focus:ring-accent';

  return (
    <div className="flex h-[var(--vh)] justify-center overflow-y-auto bg-white px-6">
      <form onSubmit={(e) => void submit(e)} className="flex w-full max-w-sm flex-col justify-center py-10">
        <h1 className="font-display text-[34px] font-black tracking-[-0.04em]">Muscu</h1>
        <p className="mt-1 text-[15px] text-ink-2">Connecte-toi pour retrouver tes séances, tes repas et tes étirements.</p>

        <label className="mt-8 block">
          <span className="mb-1.5 block text-[13px] font-semibold text-ink-2">E-mail</span>
          <input
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={field}
          />
        </label>

        <label className="mt-4 block">
          <span className="mb-1.5 block text-[13px] font-semibold text-ink-2">Mot de passe</span>
          <span className="relative block">
            <input
              type={show ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={cx(field, 'pr-12')}
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              aria-label={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              className="pressable absolute inset-y-0 right-0 grid w-12 place-items-center text-ink-3"
            >
              {show ? <EyeOff size={19} strokeWidth={2.2} /> : <Eye size={19} strokeWidth={2.2} />}
            </button>
          </span>
        </label>

        {error && (
          <div className="mt-4" role="alert">
            <Banner tone="pr">{error}</Banner>
          </div>
        )}

        <Button type="submit" full disabled={busy} aria-busy={busy} className="mt-6 min-h-[52px] text-[16px]">
          {busy ? 'Connexion…' : 'Se connecter'}
        </Button>
      </form>
    </div>
  );
}

/* --------------------------------------------------------------------------- */

function ConflictScreen({ sections, reloadAfter }: { sections: SectionId[]; reloadAfter: boolean }) {
  const [busy, setBusy] = useState<SectionId | null>(null);
  const [error, setError] = useState<string | null>(null);

  const choose = async (id: SectionId, keep: 'appareil' | 'compte'): Promise<void> => {
    setBusy(id);
    setError(null);
    try {
      await resolveConflict(id, keep);
      // Dernier choix fait, app deja ouverte : on recharge sur les bonnes donnees.
      if (reloadAfter && useSync.getState().conflicts.length === 0) window.location.reload();
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex h-[var(--vh)] justify-center overflow-y-auto bg-white px-6">
      <div className="w-full max-w-sm py-10">
        <h1 className="font-display text-[26px] font-extrabold tracking-[-0.03em]">Deux versions différentes</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
          Cet appareil et ton compte ont chacun été modifiés. Choisis la version à garder : l’autre
          reste récupérable sur le serveur.
        </p>

        {error && (
          <div className="mt-4" role="alert">
            <Banner tone="pr">{error}</Banner>
          </div>
        )}

        <ul className="mt-6 space-y-3">
          {sections.map((id) => (
            <li key={id} className="card p-4">
              <p className="font-display text-[17px] font-extrabold">{SECTION_LABELS[id]}</p>
              <div className="mt-3 flex flex-col gap-2">
                <Button full disabled={busy !== null} onClick={() => void choose(id, 'compte')}>
                  Reprendre celle du compte
                </Button>
                <Button full variant="tinted" disabled={busy !== null} onClick={() => void choose(id, 'appareil')}>
                  Garder celle de cet appareil
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
