/**
 * Couleurs des groupes musculaires, reprises de l'ancien Muscu : une couleur
 * pleine par groupe, toujours accompagnée de son abréviation ou de son nom
 * (sept teintes et plus ne restent pas toutes distinctes pour un daltonien).
 *
 * Les valeurs sont en hexadécimal et non en classes Tailwind : elles sont
 * choisies à l'exécution, et Tailwind ne génère que les classes écrites en dur.
 */

import type { MuscleGroup } from '@/types/domain';
import { MUSCLE_GROUP_LABELS } from '@/data/seedExercises';

export const MUSCLE_COLORS: Record<MuscleGroup, string> = {
  pectoraux: '#E11D48',
  dos: '#2563EB',
  epaules: '#EA580C',
  biceps: '#7C3AED',
  triceps: '#DB2777',
  'avant-bras': '#0891B2',
  quadriceps: '#059669',
  ischios: '#0D9488',
  adducteurs: '#65A30D',
  fessiers: '#C026D3',
  mollets: '#16A34A',
  abdominaux: '#CA8A04',
  cardio: '#DC2626',
};

export const MUSCLE_SHORT: Record<MuscleGroup, string> = {
  pectoraux: 'Pe',
  dos: 'Do',
  epaules: 'Ép',
  biceps: 'Bi',
  triceps: 'Tr',
  'avant-bras': 'Av',
  quadriceps: 'Qu',
  ischios: 'Is',
  adducteurs: 'Ad',
  fessiers: 'Fe',
  mollets: 'Mo',
  abdominaux: 'Ab',
  cardio: 'Ca',
};

/** Couleur d'un groupe, grise pour une valeur inconnue (ancienne donnée). */
export function muscleColor(group: string | undefined): string {
  return (group && MUSCLE_COLORS[group as MuscleGroup]) || '#8E8E93';
}

/** `#RRGGBB` + opacité → `rgba()`, pour les fonds teintés. */
export function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/**
 * Tuile carrée pleine de la couleur du groupe, avec son abréviation (« Pe »,
 * « Do »…), à la manière des icônes d'apps. `badge` ajoute une pastille
 * « +N » en bas à droite (autres groupes d'une séance).
 */
export function MuscleTile({
  group,
  size = 32,
  label,
  badge,
}: {
  group: string | undefined;
  size?: number;
  /** Texte à la place de l'abréviation du groupe (initiales d'une séance). */
  label?: string;
  badge?: number;
}) {
  const known = group !== undefined && group in MUSCLE_COLORS;
  const text = label ?? (known ? MUSCLE_SHORT[group as MuscleGroup] : '?');
  return (
    <span className="relative inline-grid shrink-0" style={{ width: size, height: size }}>
      <span
        aria-hidden
        className="inline-grid place-items-center font-display font-extrabold text-white"
        style={{
          backgroundColor: muscleColor(group),
          width: size,
          height: size,
          fontSize: Math.round(size * 0.38),
          borderRadius: Math.round(size * 0.27),
          boxShadow: 'inset 0 1px 0.5px rgb(255 255 255 / 0.35)',
        }}
        title={known ? MUSCLE_GROUP_LABELS[group as MuscleGroup] : undefined}
      >
        {text}
      </span>
      {badge !== undefined && badge > 0 && (
        <span
          aria-hidden
          className="absolute -bottom-1 -right-1 grid h-[16px] min-w-[16px] place-items-center rounded-full bg-[#3A3A3C] px-[3px] font-display text-[9px] font-extrabold text-white ring-2 ring-white"
        >
          +{badge}
        </span>
      )}
    </span>
  );
}

/**
 * Icône blanche sur une tuile de couleur pleine, comme les listes de Réglages
 * d'iOS et la page « Plus » de l'ancien Muscu.
 */
export function IconTile({
  Icon,
  color,
  size = 30,
}: {
  Icon: import('lucide-react').LucideIcon;
  color: string;
  size?: number;
}) {
  return (
    <span
      aria-hidden
      className="inline-grid shrink-0 place-items-center text-white"
      style={{
        backgroundColor: color,
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.27),
        boxShadow: 'inset 0 1px 0.5px rgb(255 255 255 / 0.35)',
      }}
    >
      <Icon size={Math.round(size * 0.58)} strokeWidth={2.3} />
    </span>
  );
}
