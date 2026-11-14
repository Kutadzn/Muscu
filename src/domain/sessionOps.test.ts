import { describe, expect, it } from 'vitest'
import {
  addExercise,
  addSet,
  createSession,
  finishSession,
  moveItem,
  removeExercise,
  toggleSetDone,
  updateSet,
} from './sessionOps'
import { set } from './testUtils'
import type { Program, Session } from './types'

const NOW = 1_000_000

function emptySession(): Session {
  return { id: 1, ...createSession(NOW, () => null) }
}

describe('createSession', () => {
  it('prépare les exercices du programme avec les séries de la dernière fois', () => {
    const program: Program = {
      id: 7,
      name: 'Pecs-Triceps',
      position: 0,
      createdAt: 0,
      items: [{ uid: 'a', exerciseId: 1, sets: 3, repMin: 8, repMax: 10 }],
    }
    const s = createSession(NOW, (id) => (id === 1 ? [set(10, 40)] : null), program)
    expect(s.programName).toBe('Pecs-Triceps')
    expect(s.exerciseIds).toEqual([1])
    expect(s.exercises[0]?.sets).toHaveLength(3)
    expect(s.exercises[0]?.sets[2]).toMatchObject({ reps: 10, weight: 40, done: false })
  })
})

describe('opérations de séance', () => {
  it("n'altère jamais la séance d'origine (immutabilité)", () => {
    const s = emptySession()
    const s2 = addExercise(s, 5, null)
    expect(s.exercises).toHaveLength(0)
    expect(s2.exercises).toHaveLength(1)
    expect(s2.exerciseIds).toEqual([5])
  })

  it('ajoute une série pré-remplie avec la précédente', () => {
    let s = addExercise(emptySession(), 5, [set(10, 40)])
    const uid = s.exercises[0]?.uid ?? ''
    s = updateSet(s, uid, 0, { weight: 45 })
    s = addSet(s, uid, null)
    expect(s.exercises[0]?.sets[1]).toMatchObject({ reps: 10, weight: 45, done: false })
  })

  it('valider une série reporte ses valeurs sur la suivante non faite', () => {
    let s = addExercise(emptySession(), 5, [set(10, 40), set(10, 40)])
    const uid = s.exercises[0]?.uid ?? ''
    s = updateSet(s, uid, 0, { weight: 42.5, reps: 9 })
    s = toggleSetDone(s, uid, 0, NOW)
    expect(s.exercises[0]?.sets[0]).toMatchObject({ done: true, completedAt: NOW })
    expect(s.exercises[0]?.sets[1]).toMatchObject({ weight: 42.5, reps: 9, done: false })

    s = toggleSetDone(s, uid, 0, NOW) // dévalider
    expect(s.exercises[0]?.sets[0]?.done).toBe(false)
  })

  it('terminer retire les séries non validées et les exercices vides', () => {
    let s = addExercise(emptySession(), 5, [set(10, 40), set(10, 40)])
    s = addExercise(s, 6, null)
    const uid = s.exercises[0]?.uid ?? ''
    s = toggleSetDone(s, uid, 0, NOW)
    const done = finishSession(s, NOW + 10)
    expect(done.status).toBe('done')
    expect(done.endedAt).toBe(NOW + 10)
    expect(done.exercises).toHaveLength(1)
    expect(done.exercises[0]?.sets).toHaveLength(1)
    expect(done.exerciseIds).toEqual([5])
  })

  it("supprimer un exercice met à jour exerciseIds", () => {
    const s = addExercise(addExercise(emptySession(), 5, null), 6, null)
    expect(removeExercise(s, s.exercises[0]?.uid ?? '').exerciseIds).toEqual([6])
  })
})

describe('moveItem', () => {
  it('échange un élément avec son voisin', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c'])
    expect(moveItem(['a', 'b', 'c'], 2, -1)).toEqual(['a', 'c', 'b'])
  })

  it('ne fait rien hors des limites', () => {
    expect(moveItem(['a', 'b'], 0, -1)).toEqual(['a', 'b'])
  })
})
