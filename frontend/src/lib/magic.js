// The Grimoire: a workout read as a magic seal.
//
// Like the progression engine, everything here is derived from the log each time it is needed.
// S.magic stores only what the log cannot know — answers, mind training and solved problems —
// so correcting a workout corrects its seal, and history from before the feature counts.
//
// The dependency runs one way: magic reads training, training never reads magic.

import { EXIDX } from './exercises.js'
import { readSession } from './progression.js'
import { avgRir } from './effort.js'
import { weekKey } from './format.js'

export const BASIC_OF = {
  push: 'force', pull: 'draw', squat: 'lift', hinge: 'burst', carry: 'hold', core: 'steady', cardio: 'breath'
}
export const BASICS = Object.values(BASIC_OF)
export const READY_AT = 3
// Training more often than this never levels anyone faster — rest is part of the training.
export const DAYS_PER_WEEK = 4
// The problems a Mach 5 flight has to solve (see mind.js).
export const FLIGHT = ['push', 'debris', 'heat', 'air', 'turn']

export const LEVELS = [
  { key: 'novice', days: 0, lessons: 0 },
  { key: 'adept', days: 8, lessons: 5 },
  { key: 'expert', days: 20, lessons: 10 },
  { key: 'hakai', days: 36, lessons: 14, flight: true, deload: true }
]

const MIND_BASIC = { breathe: 'breath', rehearse: 'steady' }

export function magicOf(S) {
  const m = (S && S.magic) || {}
  return { on: !!m.on, dismissed: !!m.dismissed, answers: m.answers || {}, minds: m.minds || [], solved: m.solved || {} }
}

/** Which of the seven movements an exercise is, or null when there is no honest answer. */
export function movementOf(exId) {
  const ex = EXIDX[exId]
  if (!ex) return null
  const n = ex.n || '', { bp, tg } = ex
  if (/carry|farmer/i.test(n)) return 'carry'
  if (/deadlift|good morning|hip thrust|glute bridge|swing/i.test(n)) return 'hinge'
  if (/squat|lunge|leg press|step-up/i.test(n)) return 'squat'
  if (bp === 'cardio') return 'cardio'
  if (bp === 'waist') return 'core'
  if (bp === 'chest') return 'push'
  if (bp === 'back') return tg === 'spine' ? 'hinge' : 'pull'
  if (bp === 'shoulders') return /row|rear|face pull/i.test(n) ? 'pull' : 'push'
  if (tg === 'triceps') return 'push'
  if (tg === 'biceps' || tg === 'forearms') return 'pull'
  if (tg === 'hamstrings' || tg === 'glutes') return 'hinge'
  if (bp === 'upper legs' || bp === 'lower legs') return 'squat'
  return null
}

const doneSets = e => (e.sets || []).filter(s => s.done)
const entriesOf = w => (w && w.entries) || []

/**
 * What an active session knows and the finished log drops: how many sets were planned (an
 * exercise skipped entirely is not kept) and the weight the app prescribed per exercise.
 */
export function sealRecord(active) {
  const rx = {}
  entriesOf(active).forEach(e => { if (e.plan && e.plan.weight > 0) rx[e.id] = e.plan.weight })
  return { planned: entriesOf(active).reduce((n, e) => n + e.sets.length, 0), rx }
}

export function sealOf(w) {
  const tally = new Map()
  const all = []
  let planned = 0
  entriesOf(w).forEach(e => {
    const sets = doneSets(e)
    planned += Math.max((e.target && e.target.sets) || 0, (e.sets || []).length)
    all.push(...sets)
    const m = movementOf(e.id)
    if (m && sets.length) tally.set(m, (tally.get(m) || 0) + sets.length)
  })
  // Map keeps insertion order, so a strict comparison lets the first-logged movement win ties.
  let movement = null
  tally.forEach((n, m) => { if (!movement || n > tally.get(movement)) movement = m })
  planned = w.planned || planned
  return {
    id: w.id, d: w.d, movement,
    sets: all.length, planned,
    ring: planned ? Math.min(1, all.length / planned) : 0,
    reps: all.reduce((n, s) => n + (s.r || 0), 0),
    sec: all.reduce((n, s) => n + (s.sec || 0) + (s.min || 0) * 60, 0),
    effort: avgRir(all)
  }
}

export function chargesOf(S) {
  const c = Object.fromEntries(BASICS.map(b => [b, 0]))
  ;(S.workouts || []).forEach(w => { const b = BASIC_OF[sealOf(w).movement]; if (b) c[b]++ })
  magicOf(S).minds.forEach(m => { const b = MIND_BASIC[m.kind]; if (b) c[b]++ })
  return c
}
export const readyBasics = S => {
  const c = chargesOf(S)
  return BASICS.filter(b => c[b] >= READY_AT)
}

/** Days trained, counting at most DAYS_PER_WEEK in any calendar week. */
export function trainingDays(S) {
  const weeks = new Map()
  ;(S.workouts || []).forEach(w => {
    if (!entriesOf(w).some(e => doneSets(e).length)) return
    const k = weekKey(w.d)
    if (!weeks.has(k)) weeks.set(k, new Set())
    weeks.get(k).add(w.d)
  })
  let n = 0
  weeks.forEach(days => { n += Math.min(DAYS_PER_WEEK, days.size) })
  return n
}

export const understoodCount = S => Object.values(magicOf(S).answers).filter(a => a && a.ok).length
export const flightSolved = S => FLIGHT.every(k => magicOf(S).solved[k])

export function levelOf(S) {
  const days = trainingDays(S), lessons = understoodCount(S)
  const needs = l => ({
    key: l.key,
    days: Math.max(0, l.days - days),
    lessons: Math.max(0, l.lessons - lessons),
    flight: !!l.flight && !flightSolved(S),
    deload: !!l.deload && !magicOf(S).answers.deload?.ok
  })
  let i = 0
  while (i + 1 < LEVELS.length) {
    const n = needs(LEVELS[i + 1])
    if (n.days || n.lessons || n.flight || n.deload) return { key: LEVELS[i].key, next: n }
    i++
  }
  return { key: LEVELS[i].key, next: null }
}

/**
 * What the caster can move, in the profile's unit: their best lift from a session that met its
 * target, never more than the app prescribed for it. Overreaching must not pay, so neither a
 * missed heavy session nor one loaded past the prescription raises this. Entries with no saved
 * goal (older or imported history) have nothing to be judged against and count as logged.
 */
export function telekinesisOf(S) {
  let best = 0
  ;(S.workouts || []).forEach(w => entriesOf(w).forEach(e => {
    const s = readSession(e)
    if (s.goal > 0 && !s.ok) return
    const cap = (w.rx && w.rx[e.id]) || Infinity
    best = Math.max(best, Math.min(s.weight, cap))
  }))
  const boost = levelOf(S).key === 'novice' ? 1 : 1 + 0.1 * understoodCount(S)
  return Math.round(best * boost * 10) / 10
}

/** The most recent lift worth picturing: a strength exercise that still exists, or null. */
export function lastLiftOf(S) {
  const ws = S.workouts || []
  for (let i = ws.length - 1; i >= 0; i--) {
    const e = entriesOf(ws[i]).find(x => EXIDX[x.id] && movementOf(x.id) !== 'cardio')
    if (e) return e.id
  }
  return null
}
