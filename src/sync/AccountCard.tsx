/**
 * Bloc « Compte » des réglages : qui est connecte, ou en est la synchro, et
 * les deux gestes utiles (synchroniser tout de suite, se deconnecter).
 */

import { useEffect, useState } from 'react';
import { Cloud, CloudOff, LogOut, RefreshCw } from 'lucide-react';
import { Button, Card, SectionLabel, cx } from '@/ui/primitives';
import { forgetDevice, syncAll, useSync, type SyncState } from './engine';
import { syncConfigured } from './config';
import { supabase } from './supabase';

const STATE_LABEL: Record<SyncState, string> = {
  off: 'Synchro désactivée',
  idle: 'À jour',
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
      <Card className="mt-2 p-4">
        <p className="truncate text-[15px] font-semibold">{email ?? '…'}</p>
        <p className={cx('mt-1 flex items-center gap-1.5 text-[13px]', ok ? 'text-ink-2' : 'text-pr')}>
          {ok ? <Cloud size={15} strokeWidth={2.3} aria-hidden /> : <CloudOff size={15} strokeWidth={2.3} aria-hidden />}
          <span aria-live="polite">
            {STATE_LABEL[state]}
            {state === 'idle' && lastSyncAt ? ` · ${since(lastSyncAt)}` : ''}
          </span>
        </p>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-3">
          Muscu, Santé et Étirements sont sauvegardés sur ton compte et identiques sur tous tes
          appareils. Les photos de progression restent sur l’appareil.
        </p>

        <div className="mt-4 flex flex-col gap-2">
          <Button
            variant="tinted"
            full
            disabled={state === 'syncing'}
            onClick={() => {
              void syncAll().then((restored) => {
                if (restored) window.location.reload();
              });
            }}
          >
            <RefreshCw size={17} strokeWidth={2.3} aria-hidden className={cx(state === 'syncing' && 'animate-spin')} />
            Synchroniser maintenant
          </Button>
          <Button
            variant="danger"
            full
            disabled={leaving}
            onClick={() => {
              setLeaving(true);
              // Les donnees restent sur l'appareil (hors ligne, elles servent
              // de base) ; seule la porte se referme.
              forgetDevice();
              void supabase().auth.signOut();
            }}
          >
            <LogOut size={17} strokeWidth={2.3} aria-hidden />
            Se déconnecter
          </Button>
        </div>
      </Card>
    </section>
  );
}
