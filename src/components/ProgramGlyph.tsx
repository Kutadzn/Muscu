import type { MuscleGroup } from '../domain/types'
import { MuscleTile } from './MuscleChip'

/** Tuile du groupe principal d'un programme, avec un compteur si d'autres groupes suivent. */
export function ProgramGlyph({ groups }: { groups: readonly MuscleGroup[] }) {
  const [main, ...rest] = groups
  if (!main) return <span className="fill size-9 shrink-0 rounded-[10px]" aria-hidden />
  return (
    <span className="relative shrink-0">
      <MuscleTile group={main} size={36} />
      {rest.length > 0 && (
        <span className="tabular absolute -right-1.5 -bottom-1 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-surface px-1 text-[10px] font-bold text-label-2 ring-2 ring-surface">
          +{rest.length}
        </span>
      )}
    </span>
  )
}
