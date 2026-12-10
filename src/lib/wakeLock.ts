/**
 * Garde l'ecran allume tant qu'une seance est en cours.
 *
 * Entre deux series, le telephone pose sur le banc se verrouillait : il
 * fallait le deverrouiller pour valider la serie suivante. Le verrou est
 * rendu par le systeme des que l'app passe en arriere-plan, d'ou la reprise
 * au retour au premier plan.
 */

import { useEffect } from 'react';

export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;

    const acquire = async () => {
      if (cancelled || document.visibilityState !== 'visible') return;
      if (lock && !lock.released) return;
      try {
        lock = await navigator.wakeLock.request('screen');
      } catch {
        /* refuse (economie d'energie, onglet en fond) : on retentera au retour */
      }
    };

    const onVisibility = () => void acquire();
    void acquire();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      void lock?.release().catch(() => undefined);
    };
  }, [active]);
}
