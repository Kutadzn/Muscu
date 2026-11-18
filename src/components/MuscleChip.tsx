import { MUSCLE_GROUP_INFO } from '../domain/muscleGroups'
import type { MuscleGroup } from '../domain/types'
import { withAlpha } from './ui/styles'

/** Étiquette colorée d'un groupe musculaire. */
export function MuscleChip({ group, size = 'sm' }: { group: MuscleGroup; size?: 'sm' | 'md' }) {
  const { label, color } = MUSCLE_GROUP_INFO[group]
  return (
    <span
      className={`inline-flex items-center rounded-full font-semibold whitespace-nowrap ${
        size === 'sm' ? 'px-2 py-0.5 text-caption' : 'px-3 py-1 text-footnote'
      }`}
      style={{ backgroundColor: withAlpha(color, 0.15), color }}
    >
      {label}
    </span>
  )
}

/**
 * Tuile carrée pleine de la couleur du groupe, avec son abréviation (« Pe », « Do »…),
 * à la manière des icônes d'apps : la couleur porte l'identité, le texte la confirme.
 */
export function MuscleTile({ group, size = 40 }: { group: MuscleGroup; size?: number }) {
  const { short, color, label } = MUSCLE_GROUP_INFO[group]
  return (
    <span
      className="inline-grid shrink-0 place-items-center font-rounded font-bold text-white"
      // Rayon proportionnel à la taille (comme les icônes d'apps), reflet clair en haut
      style={{
        backgroundColor: color,
        width: size,
        height: size,
        fontSize: size * 0.38,
        borderRadius: size * 0.27,
        boxShadow: 'inset 0 1px 0.5px rgb(255 255 255 / 0.35)',
      }}
      title={label}
      aria-hidden
    >
      {short}
    </span>
  )
}

/** Petite pastille ronde de la couleur du groupe. */
export function MuscleDot({ group, className = 'size-2.5' }: { group: MuscleGroup; className?: string }) {
  return (
    <span
      className={`inline-block shrink-0 rounded-full ${className}`}
      style={{ backgroundColor: MUSCLE_GROUP_INFO[group].color }}
      title={MUSCLE_GROUP_INFO[group].label}
    />
  )
}
