// The rules around the Grimoire's lessons, mind training and the Mach 5 flight.
// Reads take the state S; writes mutate a draft inside the store's update().

import { LESSONS, GENERAL, PROBLEMS } from './magic-lessons.js'
import { magicOf, sealOf, levelOf, readyBasics, readAsPrescribed, didSomething } from './magic.js'
import { sessionsFor, stallCount, DELOAD_AFTER } from './progression.js'
import { effectiveRoutine } from './history.js'

export const MINDS = ['study', 'breathe', 'rehearse']

const byId = id => LESSONS.find(l => l.id === id)

// Understood lessons are finished; one answered wrongly comes back the next day.
const openLessons = (S, iso) => {
  const { answers } = magicOf(S)
  return LESSONS.filter(l => { const a = answers[l.id]; return !a || (!a.ok && a.d !== iso) })
}

// Sessions without a saved goal cannot have missed it, so they never add up to a stall.
const stalled = (S, e) =>
  stallCount(sessionsFor(S, e.id).filter(s => s.goal > 0)) >= DELOAD_AFTER.linear

/** Which situational lessons this session is an example of. */
function situations(S, w) {
  const seal = sealOf(w)
  const read = w.entries.map(e => readAsPrescribed(w, e))
  const goals = read.filter(r => r.mode === 'reps' && r.goal > 0).map(r => r.goal)
  return {
    deload: w.entries.some(e => stalled(S, e)),
    'missed-reps': read.some(r => r.goal > 0 && !r.ok),
    overload: (w.prs || []).length > 0,
    effort: seal.effort != null && seal.effort < 1,
    'easy-sets': seal.effort != null && seal.effort > 4,
    volume: seal.sets >= 20,
    'rest-between': goals.some(g => g <= 6),
    'rep-ranges': goals.some(g => g >= 12),
    aerobic: seal.movement === 'cardio',
    bracing: seal.movement === 'squat' || seal.movement === 'hinge',
    balance: seal.movement === 'push'
  }
}

/** The lesson a just-finished workout teaches, if anything was done. `S` already contains `w`. */
export function lessonAfter(S, w) {
  if (!didSomething(w)) return null
  const fits = situations(S, w)
  return openLessons(S, w.d).find(l => fits[l.id]) || nextLesson(S, w.d)
}

/** The next lesson for a quiet day: general ones first, so the rest can meet their workout. */
export function nextLesson(S, iso) {
  const open = openLessons(S, iso)
  return open.find(l => GENERAL.includes(l.id)) || open[0] || null
}

function record(s) {
  s.magic = { ...(s.magic || {}), ...magicOf(s) }
  return s.magic
}

/** Record an answer. Returns whether the lesson is now understood. */
export function answerLesson(s, id, choice, iso) {
  const m = record(s)
  const prev = m.answers[id]
  if (prev?.ok) return true
  if (prev?.d === iso) return false
  const ok = byId(id)?.answer === choice
  m.answers[id] = { d: iso, ok }
  return ok
}

/** Nothing planned, nothing logged, nothing running. */
export const isRestDay = (S, iso) =>
  !S.active && !effectiveRoutine(S, iso) && !(S.workouts || []).some(w => w.d === iso && didSomething(w))

export const mindDone = (S, iso) => magicOf(S).minds.some(m => m.d === iso)

export function suggestMind(S, iso) {
  const { minds } = magicOf(S)
  const last = minds.length ? MINDS.indexOf(minds[minds.length - 1].kind) : -1
  const next = MINDS[(last + 1) % MINDS.length]
  return next === 'study' && !nextLesson(S, iso) ? 'breathe' : next
}

/** Returns false, changing nothing, when that day already has its mind training. */
export function completeMind(s, kind, iso, id) {
  if (mindDone(s, iso)) return false
  record(s).minds.push(id ? { d: iso, kind, id } : { d: iso, kind })
  return true
}

export function trySolve(s, problemId, a, b) {
  if (!['expert', 'hakai'].includes(levelOf(s).key)) return false
  const ready = readyBasics(s)
  if (!ready.includes(a) || !ready.includes(b)) return false
  const p = PROBLEMS.find(x => x.id === problemId)
  if (!p || !p.pairs.some(x => a !== b && x.includes(a) && x.includes(b))) return false
  record(s).solved[problemId] = [a, b]
  return true
}
