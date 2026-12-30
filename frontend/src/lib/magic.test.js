import { describe, it, expect } from 'vitest'
import {
  FLIGHT, magicOf, movementOf, sealOf, sealRecord, chargesOf, readyBasics, trainingDays, levelOf, telekinesisOf, lastLiftOf
} from './magic.js'
import { EXDB } from './exercises.js'

const idOf = n => EXDB.find(e => e.n === n).id
const BENCH = idOf('barbell bench press')
const ROW = idOf('barbell bent over row')
const done = (w = 60, r = 5) => ({ w, r, done: true })
const undone = () => ({ w: 60, r: 5, done: false })
const entry = (id, sets, target) => ({ id, sets, target: target === undefined ? { sets: sets.length, reps: 5 } : target })
const wk = (d, entries = [entry(BENCH, [done()])], extra = {}) => ({ id: d + Math.random(), d, entries, ...extra })
// n training days, two per week, so the weekly cap never interferes
const days = n => Array.from({ length: n }, (_, i) => {
  const d = new Date(Date.UTC(2025, 0, 6 + Math.floor(i / 2) * 7 + (i % 2)))
  return wk(d.toISOString().slice(0, 10))
})
const lessons = (n, ...ids) => {
  const a = {}
  ids.forEach(id => { a[id] = { d: '2026-01-01', ok: true } })
  for (let i = 0; Object.keys(a).length < n; i++) a['l' + i] = { d: '2026-01-01', ok: true }
  return a
}
const state = (n, answers = {}, magic = {}) => ({ unit: 'kg', workouts: days(n), magic: { on: true, answers, ...magic } })
const solved = Object.fromEntries(FLIGHT.map(k => [k, ['lift', 'burst']]))

describe('movementOf', () => {
  it.each([
    ['barbell bench press', 'push'], ['barbell deadlift', 'hinge'], ['barbell full squat', 'squat'],
    ['farmers walk', 'carry'], ['3/4 sit-up', 'core'], ['barbell bent over row', 'pull'],
    ['run', 'cardio']
  ])('%s is a %s', (n, m) => expect(movementOf(idOf(n))).toBe(m))
  it('knows nothing about an exercise that no longer exists', () => expect(movementOf('gone')).toBe(null))
})

describe('sealOf', () => {
  it('leaves the ring open by the share of sets that were skipped', () => {
    const s = sealOf(wk('2026-01-05', [entry(BENCH, [done(), done(), done(), undone()]), entry(ROW, [done(), done(), done(), undone()])]))
    expect(s.planned).toBe(8)
    expect(s.ring).toBe(0.75)
  })
  it('counts skipped exercises through the saved plan size', () => {
    expect(sealOf(wk('2026-01-05', [entry(BENCH, [done(), done()])], { planned: 8 })).ring).toBe(0.25)
  })
  it('falls back to the logged sets when an old workout saved no target', () => {
    expect(sealOf(wk('2026-01-05', [entry(BENCH, [done(), done()], null)])).ring).toBe(1)
  })
  it('never closes past a full ring', () => {
    expect(sealOf(wk('2026-01-05', [entry(BENCH, [done(), done(), done()], { sets: 2, reps: 5 })], { planned: 2 })).ring).toBe(1)
  })
  it('takes the movement with the most completed sets, first logged winning a tie', () => {
    expect(sealOf(wk('2026-01-05', [entry(BENCH, [done()]), entry(ROW, [done(), done()])])).movement).toBe('pull')
    expect(sealOf(wk('2026-01-05', [entry(BENCH, [done()]), entry(ROW, [done()])])).movement).toBe('push')
  })
  it('renders a deleted exercise as a seal without a sigil', () => {
    const s = sealOf(wk('2026-01-05', [entry('gone', [done()])]))
    expect(s.movement).toBe(null)
    expect(s.sets).toBe(1)
  })
  it('reads effort off either scale as reps in reserve', () => {
    const s = sealOf(wk('2026-01-05', [entry(BENCH, [{ ...done(), rir: 1 }, { ...done(), rpe: 7 }])]))
    expect(s.effort).toBe(2)
    expect(sealOf(wk('2026-01-05')).effort).toBe(null)
  })
})

describe('sealRecord', () => {
  it('saves what the finished log would otherwise lose', () => {
    const r = sealRecord({ entries: [
      { id: BENCH, sets: [done(), undone()], plan: { kind: 'up', weight: 62.5 } },
      { id: ROW, sets: [undone(), undone()] }
    ] })
    expect(r).toEqual({ planned: 4, rx: { [BENCH]: 62.5 } })
  })
})

describe('trainingDays', () => {
  const on = ds => trainingDays({ workouts: ds.map(d => wk(d)) })
  it('counts at most four days in one calendar week', () => {
    expect(on(['2026-01-05', '2026-01-06', '2026-01-07', '2026-01-08', '2026-01-09', '2026-01-10'])).toBe(4)
  })
  it('counts two workouts on one day once', () => expect(on(['2026-01-05', '2026-01-05'])).toBe(1))
  it('ignores a workout in which nothing was completed', () => {
    expect(trainingDays({ workouts: [wk('2026-01-05', [entry(BENCH, [undone()])])] })).toBe(0)
  })
})

describe('charges', () => {
  it('come from seals and from mind training', () => {
    const S = { workouts: days(3), magic: { on: true, minds: [{ d: '2026-01-01', kind: 'breathe' }, { d: '2026-01-02', kind: 'rehearse' }, { d: '2026-01-03', kind: 'study' }] } }
    expect(chargesOf(S)).toMatchObject({ force: 3, breath: 1, steady: 1, draw: 0 })
    expect(readyBasics(S)).toEqual(['force'])
  })
})

describe('levelOf', () => {
  const key = (...a) => levelOf(state(...a)).key
  it('needs both training and understanding', () => {
    expect(key(8, lessons(5))).toBe('adept')
    expect(key(7, lessons(16))).toBe('novice')
    expect(key(100, lessons(4))).toBe('novice')
    expect(key(20, lessons(10))).toBe('expert')
  })
  it('opens Hakai only with the flight solved and the deload understood', () => {
    expect(key(36, lessons(14, 'deload'))).toBe('expert')
    expect(key(36, lessons(14), { solved })).toBe('expert')
    expect(key(36, lessons(14, 'deload'), { solved })).toBe('hakai')
  })
  it('says what is left', () => {
    expect(levelOf(state(6, lessons(5))).next).toEqual({ key: 'adept', days: 2, lessons: 0, flight: false, deload: false })
    expect(levelOf(state(36, lessons(14), {})).next).toEqual({ key: 'hakai', days: 0, lessons: 0, flight: true, deload: true })
    expect(levelOf(state(36, lessons(14, 'deload'), { solved })).next).toBe(null)
  })
  it('does not count a wrong answer', () => {
    const a = lessons(5); a.l0.ok = false
    expect(key(8, a)).toBe('novice')
  })
})

describe('telekinesisOf', () => {
  const S = (sets, extra) => ({ unit: 'kg', workouts: [wk('2026-01-05'), wk('2026-01-06', sets, extra)] })
  it('ignores a heavier session that missed its target', () => {
    expect(telekinesisOf(S([entry(BENCH, [done(100, 2)])]))).toBe(60)
  })
  it('gives nothing for loading past what the app prescribed', () => {
    expect(telekinesisOf(S([entry(BENCH, [done(100, 5)])], { rx: { [BENCH]: 62.5 } }))).toBe(62.5)
  })
  it('takes history without a saved target as logged', () => {
    expect(telekinesisOf(S([entry(BENCH, [done(80, 3)], null)]))).toBe(80)
  })
  it('is multiplied by understanding from Adept on', () => {
    expect(telekinesisOf(state(8, lessons(5)))).toBe(90)
    expect(telekinesisOf(state(7, lessons(5)))).toBe(60)
  })
  it('is zero for an empty log', () => expect(telekinesisOf({ workouts: [] })).toBe(0))
})

describe('magicOf', () => {
  it('fills in whatever a profile is missing', () => {
    const empty = { on: false, dismissed: false, answers: {}, minds: [], solved: {} }
    expect(magicOf({})).toEqual(empty)
    expect(magicOf({ magic: null })).toEqual(empty)
    expect(magicOf({ magic: { on: true } })).toEqual({ ...empty, on: true })
  })
})

describe('lastLiftOf', () => {
  it('is the newest strength exercise that still exists', () => {
    expect(lastLiftOf({ workouts: [wk('2026-01-05'), wk('2026-01-06', [entry(idOf('run'), [done()]), entry('gone', [done()])])] })).toBe(BENCH)
  })
  it('is null for an empty log', () => expect(lastLiftOf({ workouts: [] })).toBe(null))
})
