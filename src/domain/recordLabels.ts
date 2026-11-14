import type { RecordType } from './calc/records'
import { formatKg, formatNumber, formatSeconds } from './format'
import type { ExerciseKind } from './types'

/** Libellé d'un record, adapté au type d'exercice. */
export function recordLabel(type: RecordType, kind: ExerciseKind): string {
  switch (type) {
    case 'maxWeight':
      return kind === 'bodyweight' ? 'Lest max' : 'Poids max'
    case 'best1RM':
      return '1RM estimé'
    case 'bestVolume':
      if (kind === 'weighted') return 'Volume / séance'
      return kind === 'timed' ? 'Durée totale' : 'Reps / séance'
    case 'maxReps':
      return kind === 'timed' ? 'Durée max' : 'Reps max'
  }
}

/** Valeur d'un record mise en forme avec son unité. */
export function formatRecordValue(type: RecordType, kind: ExerciseKind, value: number): string {
  if (type === 'maxWeight' || type === 'best1RM') return formatKg(value)
  if (type === 'bestVolume' && kind === 'weighted') return formatKg(value)
  if (kind === 'timed') return formatSeconds(value)
  return `${formatNumber(value)} reps`
}
