// Pre-workout body scan — soreness per muscle, one scan per day.
//
// The idea: before you train, you tell the System where you are sore. That is a five-second
// question with a real answer, and it is the one piece of information a training log cannot
// infer from itself — a log knows what you lifted, never how it landed.
//
// Stored shape on S:
//   scan: { d: 'YYYY-MM-DD', m: { chest: 2, quadriceps: 1 } }
//
// A scan belongs to a DAY, and is read *through* the date rather than reset by a timer.
// Nothing to schedule, nothing to wake up, nothing to miss: yesterday's soreness simply
// stops being today's the moment the date changes. A stale map is therefore impossible.

import { MUSCLES } from './muscles.js'
import { todayISO } from './format.js'

/** Soreness steps. 0 is the resting state and is never stored — it means "not sore". */
export const SORE = [0, 1, 2, 3]
export const SORE_NAME = { 0: 'Fresh', 1: 'Mild', 2: 'Sore', 3: 'Very sore' }
export const SORE_SHORT = { 0: '—', 1: 'Mild', 2: 'Sore', 3: 'Bad' }

/** At or above this, the System flags the muscle against today's plan. */
export const SORE_BLOCK = 2

/** One tap of the scan: 0 -> 1 -> 2 -> 3 -> 0. */
export const cycleSore = v => ((Number(v) || 0) + 1) % 4

/** Today's map, or null when today has not been scanned. */
export function scanOf(S, iso = todayISO()) {
  const sc = S && S.scan
  return sc && sc.d === iso ? (sc.m || {}) : null
}

export const scannedToday = (S, iso = todayISO()) => scanOf(S, iso) !== null

export function soreOf(S, slug, iso = todayISO()) {
  const m = scanOf(S, iso)
  return m ? m[slug] || 0 : 0
}

/** How many muscles were marked at all — the "nothing to report" case reads differently. */
export function soreCount(S, iso = todayISO()) {
  const m = scanOf(S, iso) || {}
  return MUSCLES.filter(k => (m[k] || 0) > 0).length
}

/** Muscles flagged as a problem today, worst first. */
export function flagged(S, iso = todayISO()) {
  const m = scanOf(S, iso) || {}
  return MUSCLES.filter(k => (m[k] || 0) >= SORE_BLOCK).sort((a, b) => (m[b] || 0) - (m[a] || 0))
}

/**
 * Where today's prescribed work collides with today's soreness.
 *
 * `load` is effective sets per muscle (lib/muscles.js), so this asks "does the session
 * actually work this muscle", not merely "is it in the plan" — a routine that lists a
 * muscle at one set is not a reason to warn. Informational only: the app never blocks a
 * session on this, because soreness is a sensation and the person holding the barbell
 * knows more about it than the app does.
 */
export function clashOf(S, load, iso = todayISO()) {
  const bad = flagged(S, iso)
  if (!bad.length) return []
  const m = scanOf(S, iso) || {}
  return bad
    .filter(slug => (load && load[slug]) > 0)
    .map(slug => ({ slug, sore: m[slug] || 0, sets: Math.round((load[slug] || 0) * 10) / 10 }))
}

/** Muscles the plan loads but the scan marked clean — the reassuring half of the answer. */
export function clearOf(S, load, iso = todayISO()) {
  const m = scanOf(S, iso)
  if (!m) return []
  return MUSCLES.filter(slug => (load && load[slug]) > 0 && (m[slug] || 0) < SORE_BLOCK)
}
