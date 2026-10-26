// XP and level — DERIVED ON READ, never stored.
//
// Every number here is a pure function of S.workouts, recomputed on each read. Nothing
// writes back into a finished workout, for exactly the reason lib/progression.js derives
// the next load from the log instead of keeping a counter: a stored total drifts the
// moment a set is corrected, an import lands, or two devices sync with different ideas of
// the sum. Derive it and the level is always a restatement of the log — never a second
// source of truth that can disagree with it.
//
// The consequence, accepted deliberately: deleting a workout de-levels you. That is the
// correct behaviour. The level describes the log; it is not a possession.
//
// The economy is exported so the audit panel in SystemPanel.jsx can show the breakdown.
// progression.js earned its trust by making its rule visible ("a suggestion you can't
// audit is one you stop trusting"). A level bar deserves the same treatment.

import { modeOf, streakWeeks } from './history.js'

/* ---- the economy --------------------------------------------------------- */
// Tuned so an ordinary session — call it 5 exercises × 3 sets, ~120 reps, a couple of
// sets taken near failure — lands around 250–350 XP. That is a level every week or two
// of consistent training. Not a level a day: a bar that fills no matter what you do
// carries no information.
export const XP = {
  perSet: 10,           // showing up for the set at all
  perRep: 1,            // the work, in reps
  perHoldSec: 0.2,      // a 45 s hold -> 9 XP
  perCardioMin: 1,
  // Proximity to failure, because that is what actually drives adaptation. RIR counts the
  // reps still in the tank; RPE reads the same effort off the top of a 10-point scale.
  // Only the last few steps pay, which is the truth of it — a set of 12 you could have
  // done 20 times is not the same set as one you could have done 12 times.
  rirBonus: { 0: 8, 1: 6, 2: 4 },
  rpeBonus: { 8: 4, 9: 6, 10: 8 },
  sessionComplete: 50,  // every prescribed set was ticked
  streakWeek: 25,       // per week of unbroken training, added as a flat total
}

/* ---- the curve ----------------------------------------------------------- */
// XP needed to get from `level` to `level + 1`. Linear growth keeps the bar legible:
// the same distance means the same amount of work at every level, so the bar never
// starts lying about effort the way an exponential curve does.
export const spanAt = level => 200 + 100 * (Math.max(1, level | 0) - 1)

/** Cumulative XP required to *be* at `level` (level 1 = 0 XP). */
export function totalAt(level) {
  let sum = 0
  for (let l = 1; l < Math.max(1, level | 0); l++) sum += spanAt(l)
  return sum
}

/** Inverse of totalAt, plus everything a progress bar needs. */
export function levelFromXp(xp) {
  const total = Math.max(0, Math.floor(Number(xp) || 0))
  let level = 1, into = total
  while (into >= spanAt(level) && level < 9999) { into -= spanAt(level); level++ }
  const span = spanAt(level)
  return {
    level,
    into,
    span,
    toNext: span - into,
    pct: span > 0 ? into / span : 0,
    total,
  }
}

/* ---- ranks --------------------------------------------------------------- */
export const RANKS = [
  { at: 1, name: 'E-Rank' },
  { at: 5, name: 'D-Rank' },
  { at: 10, name: 'C-Rank' },
  { at: 20, name: 'B-Rank' },
  { at: 35, name: 'A-Rank' },
  { at: 50, name: 'S-Rank' },
  { at: 75, name: 'National Level' },
]

export function rankOf(level) {
  let cur = RANKS[0]
  for (const r of RANKS) if (level >= r.at) cur = r
  return cur
}

/** The next tier and the level it unlocks at, or null at the top. */
export function nextRankOf(level) {
  for (const r of RANKS) if (level < r.at) return r
  return null
}

/* ---- the arithmetic ------------------------------------------------------ */
const effortBonus = s => {
  if (s.rir != null && XP.rirBonus[s.rir] != null) return XP.rirBonus[s.rir]
  if (s.rpe != null && XP.rpeBonus[s.rpe] != null) return XP.rpeBonus[s.rpe]
  return 0
}

/** One logged set, split into its sources so the panel can itemise them. */
function setParts(s, mode) {
  const work =
    mode === 'cardio' ? XP.perCardioMin * (s.min || 0)
    : mode === 'time' ? XP.perHoldSec * (s.sec || 0)
    : XP.perRep * (s.r || 0)
  return { base: XP.perSet, work, effort: effortBonus(s) }
}

/**
 * Everything, from the log.
 * Returns the level bar's inputs plus the breakdown that produced them.
 */
export function xpOf(S) {
  const br = { sets: 0, work: 0, effort: 0, completion: 0, streak: 0 }
  let totalSets = 0, totalReps = 0, sessions = 0, completeSessions = 0

  for (const w of (S && S.workouts) || []) {
    sessions++
    // A session counts as complete only if it prescribed something and every one of those
    // sets was ticked. An entry whose sets were all skipped is not a completed session —
    // the completeness bonus is for finishing the work, not for opening the screen.
    let ok = (w.entries || []).length > 0

    for (const e of w.entries || []) {
      const all = e.sets || []
      const done = all.filter(s => s.done)
      if (!done.length || done.length !== all.length) { ok = false }
      if (!done.length) continue

      const mode = modeOf(e.target || e)
      for (const s of done) {
        const p = setParts(s, mode)
        br.sets += p.base
        br.work += p.work
        br.effort += p.effort
        totalSets++
        totalReps += s.r || 0
      }
    }

    if (ok) { br.completion += XP.sessionComplete; completeSessions++ }
  }

  const streak = streakWeeks(S)
  br.streak = XP.streakWeek * streak

  const xp = Math.round(br.sets + br.work + br.effort + br.completion + br.streak)
  const lvl = levelFromXp(xp)

  return {
    ...lvl,
    rank: rankOf(lvl.level),
    nextRank: nextRankOf(lvl.level),
    breakdown: br,
    totalSets,
    totalReps,
    sessions,
    completeSessions,
    streak,
  }
}

/** XP a single finished workout is worth — for when History wants to show it. */
export function xpOfWorkout(w) {
  let xp = 0
  for (const e of (w && w.entries) || []) {
    const mode = modeOf(e.target || e)
    for (const s of (e.sets || []).filter(s => s.done)) {
      const p = setParts(s, mode)
      xp += p.base + p.work + p.effort
    }
  }
  return Math.round(xp)
}
