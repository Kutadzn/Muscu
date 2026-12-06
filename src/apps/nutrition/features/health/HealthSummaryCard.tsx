/**
 * Résumé santé sur l'accueil (ajout Muscu) : IMC et sa classe, lien vers
 * l'onglet Santé. Rien si le profil n'est pas encore rempli.
 */

import { useNavigate } from 'react-router-dom';
import { ChevronRight, HeartPulse } from 'lucide-react';
import { Card } from '@nutrition/components/ui';
import { useProfileStore } from '@nutrition/store/profileStore';
import { useWeightStore } from '@nutrition/store/weightStore';
import { bmi, bmiVerdict } from '@nutrition/lib/health';

const COLOR = { bon: '#34C759', attention: '#FF9500', risque: '#FF3B30', info: '#0A84FF' } as const;

export function HealthSummaryCard() {
  const navigate = useNavigate();
  const profile = useProfileStore((s) => s.profile);
  const weights = useWeightStore((s) => s.weights);
  if (!profile) return null;

  const last = weights.reduce<(typeof weights)[number] | undefined>((b, w) => (!b || w.date >= b.date ? w : b), undefined);
  const value = bmi(last?.kg ?? profile.weightKg, profile.heightCm);
  const verdict = bmiVerdict(value);

  return (
    <Card className="!p-0">
      <button type="button" onClick={() => navigate('/sante')} className="pressable flex w-full items-center gap-3 p-4 text-left">
        <span
          aria-hidden
          className="grid h-10 w-10 shrink-0 place-items-center rounded-[11px] text-white"
          style={{ backgroundColor: '#FF375F', boxShadow: 'inset 0 1px 0.5px rgb(255 255 255 / 0.35)' }}
        >
          <HeartPulse size={22} strokeWidth={2.3} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-semibold">Bilan santé</span>
          <span className="block text-[13px] text-text-muted">
            IMC {value.toLocaleString('fr-FR', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} ·{' '}
            <span style={{ color: COLOR[verdict.level] }} className="font-semibold">
              {verdict.label}
            </span>
          </span>
        </span>
        <ChevronRight size={18} className="shrink-0 text-text-faint" />
      </button>
    </Card>
  );
}
