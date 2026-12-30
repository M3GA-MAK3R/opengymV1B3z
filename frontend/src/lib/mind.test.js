import { describe, it, expect } from 'vitest'
import { LESSONS, PROBLEMS } from './magic-lessons.js'
import {
  lessonAfter, nextLesson, answerLesson, isRestDay, mindDone, suggestMind, completeMind, trySolve
} from './mind.js'
import { BASICS, FLIGHT, chargesOf } from './magic.js'
import { EXDB } from './exercises.js'

const idOf = n => EXDB.find(e => e.n === n).id
const BENCH = idOf('barbell bench press')
const D = '2026-01-07'   // a Wednesday
const wk = (d, reps, over = {}) => ({
  id: d, d, prs: [], entries: [{ id: BENCH, target: { sets: reps.length, reps: 8 }, sets: reps.map(r => ({ w: 60, r, done: true })) }], ...over
})
const st = (workouts = [], magic = {}) => ({
  unit: 'kg', workouts, routines: [{ id: 'r1', ex: [{ id: BENCH }] }], week: {}, dayPlan: {}, active: null, magic: { on: true, ...magic }
})
const know = (...ids) => Object.fromEntries(ids.map(id => [id, { d: '2026-01-01', ok: true }]))
const all = LESSONS.map(l => l.id)

describe('the lessons', () => {
  it('are sixteen complete, distinct lessons', () => {
    expect(new Set(all).size).toBe(16)
    LESSONS.forEach(l => {
      expect(l.options).toHaveLength(3)
      expect(l.options[l.answer]).toBeTruthy()
      expect(l.title && l.body && l.q && l.why).toBeTruthy()
      expect(l.body.split(/\s+/).length).toBeLessThanOrEqual(60)
    })
  })
})

describe('lessonAfter', () => {
  const after = (w, before = [], magic) => lessonAfter(st([...before, w], magic), w)?.id
  it('follows what happened in the session', () => {
    expect(after(wk(D, [8, 8, 5]))).toBe('missed-reps')
    expect(after(wk(D, [8, 8, 8], { prs: [BENCH] }))).toBe('overload')
    expect(after(wk(D, [8, 8, 8]))).toBe('balance')
  })
  it('does not call the prescribed reps a miss when the plan names a higher range', () => {
    const w = wk(D, [6, 6, 6], { rx: { [BENCH]: { w: 60, r: 6 } } })
    expect(after(w)).not.toBe('missed-reps')
    expect(after(wk(D, [6, 6, 5], { rx: { [BENCH]: { w: 60, r: 6 } } }))).toBe('missed-reps')
  })
  it('teaches nothing after a workout in which nothing was done', () => {
    expect(after(wk(D, [], { entries: [] }))).toBe(undefined)
  })
  it('teaches the deload once a lift has stalled three times', () => {
    expect(after(wk(D, [8, 5]), [wk('2026-01-01', [8, 5]), wk('2026-01-04', [8, 5])])).toBe('deload')
  })
  it('does not mistake old history without targets for a stall', () => {
    const old = d => { const w = wk(d, [8, 8]); w.entries[0].target = null; return w }
    expect(after(old(D), [old('2026-01-01'), old('2026-01-04')])).not.toBe('deload')
  })
  it('moves on from a lesson already understood', () => {
    expect(after(wk(D, [8, 8, 5]), [], { answers: know('missed-reps') })).toBe('balance')
  })
  it('has nothing left once everything is understood', () => {
    expect(after(wk(D, [8, 8, 5]), [], { answers: know(...all) })).toBe(undefined)
  })
  it('survives an exercise that no longer exists', () => {
    const w = wk(D, [8]); w.entries[0].id = 'gone'
    expect(after(w)).toBeTruthy()
  })
})

describe('answerLesson', () => {
  const l = LESSONS[0], wrong = (l.answer + 1) % 3
  it('waits until the next day after a wrong answer', () => {
    const S = st([], { answers: know(...all.filter(id => id !== l.id)) })
    expect(answerLesson(S, l.id, wrong, D)).toBe(false)
    expect(nextLesson(S, D)).toBe(null)
    expect(answerLesson(S, l.id, l.answer, D)).toBe(false)
    expect(nextLesson(S, '2026-01-08').id).toBe(l.id)
    expect(answerLesson(S, l.id, l.answer, '2026-01-08')).toBe(true)
    expect(nextLesson(S, '2026-01-09')).toBe(null)
  })
  it('never un-learns', () => {
    const S = st([], { answers: know(l.id) })
    answerLesson(S, l.id, wrong, D)
    expect(S.magic.answers[l.id].ok).toBe(true)
  })
})

describe('isRestDay', () => {
  it('is a day with nothing planned, logged or running', () => {
    expect(isRestDay(st(), D)).toBe(true)
    expect(isRestDay({ ...st(), week: { 3: 'r1' } }, D)).toBe(false)
    expect(isRestDay({ ...st(), week: { 3: 'r1' }, dayPlan: { [D]: 'rest' } }, D)).toBe(true)
    expect(isRestDay(st([wk(D, [8])]), D)).toBe(false)
    expect(isRestDay(st([wk(D, [], { entries: [] })]), D)).toBe(true)
    expect(isRestDay({ ...st(), active: { entries: [] } }, D)).toBe(false)
  })
})

describe('mind training', () => {
  it('counts once a day, on the day it started', () => {
    const S = st()
    expect(completeMind(S, 'breathe', D)).toBe(true)
    expect(completeMind(S, 'breathe', D)).toBe(false)
    expect(chargesOf(S).breath).toBe(1)
    expect(mindDone(S, D)).toBe(true)
    expect(mindDone(S, '2026-01-08')).toBe(false)
  })
  it('rotates, and drops study when no lesson is left', () => {
    const last = (kind, answers) => suggestMind(st([], { answers, minds: [{ d: '2026-01-05', kind }] }), D)
    expect(suggestMind(st(), D)).toBe('study')
    expect(last('study')).toBe('breathe')
    expect(last('breathe')).toBe('rehearse')
    expect(last('rehearse')).toBe('study')
    expect(last('rehearse', know(...all))).toBe('breathe')
  })
})

describe('Mach 5', () => {
  // 20 training days of pushing, ten lessons, and Steady charged by rehearsing
  const expert = () => st(
    Array.from({ length: 20 }, (_, i) => wk(new Date(Date.UTC(2025, 0, 6 + Math.floor(i / 2) * 7 + (i % 2))).toISOString().slice(0, 10), [8])),
    { answers: know(...all.slice(0, 10)), minds: ['01', '02', '03'].map(d => ({ d: '2026-01-' + d, kind: 'rehearse' })) })
  it('has a problem for each part of the flight, none needing Hold', () => {
    expect(PROBLEMS.map(p => p.id)).toEqual(FLIGHT)
    PROBLEMS.forEach(p => {
      expect(p.pairs.some(pair => !pair.includes('hold'))).toBe(true)
      p.pairs.flat().forEach(b => expect(BASICS).toContain(b))
    })
  })
  it('accepts a working pair in either order', () => {
    const a = expert(), b = expert()
    expect(trySolve(a, 'debris', 'force', 'steady')).toBe(true)
    expect(trySolve(b, 'debris', 'steady', 'force')).toBe(true)
    expect(a.magic.solved.debris).toEqual(['force', 'steady'])
  })
  it('refuses a wrong pair, a basic that is not ready, and anyone below Expert', () => {
    const S = expert()
    expect(trySolve(S, 'heat', 'force', 'steady')).toBe(false)
    expect(trySolve(S, 'debris', 'force', 'draw')).toBe(false)
    expect(trySolve({ ...S, workouts: S.workouts.slice(0, 6) }, 'debris', 'force', 'steady')).toBe(false)
    expect(S.magic.solved || {}).toEqual({})
  })
})

describe('a profile whose magic record is incomplete', () => {
  it.each([[{ on: true }], [null], [undefined]])('%j reads and writes like an empty one', magic => {
    const S = { ...st(), magic }
    expect(nextLesson(S, D)).toBeTruthy()
    expect(suggestMind(S, D)).toBe('study')
    expect(completeMind(S, 'study', D, LESSONS[0].id)).toBe(true)
    expect(answerLesson(S, LESSONS[0].id, LESSONS[0].answer, D)).toBe(true)
    expect(trySolve(S, 'debris', 'force', 'steady')).toBe(false)
  })
})
