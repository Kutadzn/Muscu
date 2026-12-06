/**
 * Bloc « Compte » des réglages : qui est connecte, ou en est la synchro, et
 * les deux gestes utiles (synchroniser tout de suite, se deconnecter).
 */

import { useEffect, useState } from 'react';
import { Cloud, CloudOff, LogOut, RefreshCw } from 'lucide-react';
import { Card, SectionLabel, cx } from '@/ui/primitives';
import { forgetDevice, syncAll, useSync, type SyncState } from './engine';
import { syncConfigured } from './config';
import { supabase } from './supabase';

const STATE_LABEL: Record<SyncState, string> = {
  off: 'Synchro désactivée',
  idle: 'Synchronisé',
  syncing: 'Synchronisation…',
  offline: 'Hors ligne : envoi au retour du réseau',
  conflict: 'Un choix t’attend à la réouverture',
  update: 'Mets l’app à jour sur tes autres appareils',
  error: 'Échec de la dernière synchro',
};

function since(ts: number | null): string {
  if (!ts) return '';
  const min = Math.round((Date.now() - ts) / 60000);
  if (min < 1) return 'à l’instant';
  if (min < 60) return `il y a ${min} min`;
  return new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export default function AccountCard() {
  const state = useSync((s) => s.state);
  const lastSyncAt = useSync((s) => s.lastSyncAt);
  const [email, setEmail] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!syncConfigured) return;
    void supabase()
      .auth.getUser()
      .then(({ data }) => setEmail(data.user?.email ?? null));
  }, []);

  if (!syncConfigured) return null;

  const ok = state === 'idle' || state === 'syncing';

  return (
    <section>
      <SectionLabel>Compte</SectionLabel>
      <Card className="mt-2 divide-y divide-line overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5">
          <span
            className={cx(
              'grid h-8 w-8 shrink-0 place-items-center rounded-lg',
              ok ? 'bg-done-soft text-done' : 'bg-pr-soft text-pr',
            )}
            aria-hidden
          >
            {ok ? <Cloud size={18} strokeWidth={2.3} /> : <CloudOff size={18} strokeWidth={2.3} />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-semibold">{email ?? '…'}</span>
            <span className="block text-[13px] text-ink-2" aria-live="polite">
              {STATE_LABEL[state]}
              {state === 'idle' && lastSyncAt ? ` · ${since(lastSyncAt)}` : ''}
            </span>
          </span>
        </div>
        <button
          type="button"
          disabled={state === 'syncing'}
          onClick={() => {
            void syncAll().then((restored) => {
              if (restored) window.location.reload();
            });
          }}
          className="pressable flex min-h-[52px] w-full items-center gap-3 px-4 text-left text-[15px] font-semibold text-accent active:bg-alt disabled:opacity-50"
        >
          <RefreshCw size={18} strokeWidth={2.3} aria-hidden className={cx('mx-[7px]', state === 'syncing' && 'animate-spin')} />
          Synchroniser maintenant
        </button>
        <button
          type="button"
          disabled={leaving}
          onClick={() => {
            setLeaving(true);
            // Les donnees restent sur l'appareil ; seule la porte se referme.
            forgetDevice();
            void supabase().auth.signOut();
          }}
          className="pressable flex min-h-[52px] w-full items-center gap-3 px-4 text-left text-[15px] font-semibold text-red-600 active:bg-alt disabled:opacity-50"
        >
          <LogOut size={18} strokeWidth={2.3} aria-hidden className="mx-[7px]" />
          Se déconnecter
        </button>
      </Card>
    </section>
  );
}
