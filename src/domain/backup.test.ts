import { describe, expect, it } from 'vitest'
import { BackupError, parseBackup } from './backup'
import { at, session, set } from './testUtils'

const valid = {
  app: 'muscu',
  version: 1,
  exportedAt: 123,
  exercises: [{ id: 1, name: 'Squat', muscleGroup: 'jambes', kind: 'weighted', isCustom: false, archived: false }],
  programs: [{ id: 1, name: 'Jambes', position: 0, createdAt: 0, items: [{ uid: 'x', exerciseId: 1, sets: 4, repMin: 8, repMax: 10 }] }],
  sessions: [session(1, at(2026, 11, 14), { 1: [set(10, 60)] })],
  bodyEntries: [{ id: 1, date: '2026-11-14', weightKg: 72.5 }],
  settings: [{ key: 'restSeconds', value: 90 }],
}

describe('parseBackup', () => {
  it('accepte une sauvegarde valide, y compris après un aller-retour JSON', () => {
    const data = parseBackup(JSON.parse(JSON.stringify(valid)))
    expect(data.sessions).toHaveLength(1)
    expect(data.bodyEntries[0]?.weightKg).toBe(72.5)
  })

  it("refuse un fichier qui ne vient pas de l'app", () => {
    expect(() => parseBackup({ foo: 1 })).toThrow(BackupError)
    expect(() => parseBackup(null)).toThrow(BackupError)
  })

  it('refuse une version inconnue', () => {
    expect(() => parseBackup({ ...valid, version: 99 })).toThrow(/Version/)
  })

  it("indique l'élément mal formé", () => {
    const broken = { ...valid, exercises: [...valid.exercises, { id: 2, name: 'X', muscleGroup: 'nuque' }] }
    expect(() => parseBackup(broken)).toThrow('exercice n°2')
  })
})
