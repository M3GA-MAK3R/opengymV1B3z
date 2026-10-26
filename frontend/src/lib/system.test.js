import { describe, it, expect } from 'vitest'
import { xpOf, xpOfWorkout, levelFromXp, totalAt, spanAt, rankOf, nextRankOf, XP } from './xp.js'
import { cycleSore, scanOf, flagged, clashOf, soreCount } from './soreness.js'
import { todayISO } from './format.js'

/* ------------------------------------------------------------------ xp ---- */

const aSet = (o = {}) => ({ done: true, r: 10, w: 60, rir: 0, ...o })
const aWorkout = (over = {}) => ({
  d: todayISO(),
  entries: [{
    id: 'bench-press',
    target: { id: 'bench-press', mode: 'reps' },
    sets: [aSet(), aSet(), aSet()],
  }],
  ...over,
})

describe('the level curve', () => {
  it('fills, and rolls over exactly at the boundary', () => {
    expect(levelFromXp(0)).toMatchObject({ level: 1, into: 0, span: 200, toNext: 200, pct: 0 })
    expect(levelFromXp(199)).toMatchObject({ level: 1, into: 199, toNext: 1 })
    expect(levelFromXp(200)).toMatchObject({ level: 2, into: 0, span: 300 })
    expect(levelFromXp(499)).toMatchObject({ level: 2, into: 299, toNext: 1 })
    expect(levelFromXp(500)).toMatchObject({ level: 3, into: 0, span: 400 })
  })

  it('is an exact inverse of its own cumulative sum', () => {
    for (let l = 1; l <= 20; l++) {
      expect(totalAt(l + 1) - spanAt(l)).toBe(totalAt(l))
      expect(levelFromXp(totalAt(l)).level).toBe(l)
      expect(levelFromXp(totalAt(l + 1) - 1)).toMatchObject({ level: l, toNext: 1 })
    }
  })

  it('never runs backwards, and survives junk input', () => {
    let prev = 0
    for (let xp = 0; xp <= 4000; xp += 7) {
      const { level } = levelFromXp(xp)
      expect(level).toBeGreaterThanOrEqual(prev)
      prev = level
    }
    expect(levelFromXp(-500).level).toBe(1)
    expect(levelFromXp(undefined).level).toBe(1)
    expect(levelFromXp(NaN).level).toBe(1)
  })
})

describe('xp derived from the log', () => {
  it('prices a finished session as base + work + effort + completion + streak', () => {
    const S = { workouts: [aWorkout()] }
    const r = xpOf(S)
    expect(r.breakdown.sets).toBe(3 * XP.perSet)              // 30
    expect(r.breakdown.work).toBe(3 * 10 * XP.perRep)         // 30
    expect(r.breakdown.effort).toBe(3 * XP.rirBonus[0])       // 24, all three taken to failure
    expect(r.breakdown.completion).toBe(XP.sessionComplete)   // 50
    expect(r.breakdown.streak).toBe(XP.streakWeek)            // one week, this week
    expect(r.total).toBe(30 + 30 + 24 + 50 + 25)
    expect(r.totalSets).toBe(3)
    expect(r.totalReps).toBe(30)
    expect(r.completeSessions).toBe(1)
    expect(r).toMatchObject({ level: 1, into: 159, toNext: 41 })
  })

  it('withholds the completion bonus when a prescribed set was skipped', () => {
    const S = {
      workouts: [aWorkout({
        entries: [{
          id: 'bench-press',
          target: { id: 'bench-press', mode: 'reps' },
          sets: [aSet(), aSet(), { done: false, r: 0 }],
        }],
      })],
    }
    const r = xpOf(S)
    expect(r.breakdown.completion).toBe(0)
    expect(r.completeSessions).toBe(0)
    expect(r.totalSets).toBe(2)          // the skipped set is not paid for
    expect(r.breakdown.effort).toBe(2 * XP.rirBonus[0])
  })

  it('pays nothing for an opened-but-abandoned session', () => {
    const S = {
      workouts: [aWorkout({
        entries: [{ id: 'bench-press', target: { id: 'bench-press', mode: 'reps' }, sets: [{ done: false, r: 0 }] }],
      })],
    }
    const r = xpOf(S)
    expect(r.breakdown.sets).toBe(0)
    expect(r.breakdown.work).toBe(0)
    expect(r.completeSessions).toBe(0)
    expect(r.total).toBe(XP.streakWeek)  // the week was still trained in
  })

  it('prices a hold by the second and cardio by the minute', () => {
    const S = {
      workouts: [{
        d: todayISO(),
        entries: [
          { id: 'plank', target: { id: 'plank', mode: 'time' }, sets: [{ done: true, sec: 45 }] },
          { id: 'running', target: { id: 'running', mode: 'cardio' }, sets: [{ done: true, min: 20 }] },
        ],
      }],
    }
    const r = xpOf(S)
    expect(r.breakdown.work).toBe(45 * XP.perHoldSec + 20 * XP.perCardioMin)  // 9 + 20
    expect(r.breakdown.sets).toBe(2 * XP.perSet)
  })

  it('reads effort off RPE when there is no RIR', () => {
    const S = {
      workouts: [aWorkout({
        entries: [{ id: 'bench-press', target: { id: 'bench-press', mode: 'reps' }, sets: [{ done: true, r: 5, rpe: 10 }] }],
      })],
    }
    expect(xpOf(S).breakdown.effort).toBe(XP.rpeBonus[10])
  })

  it('is empty rather than broken on a fresh profile', () => {
    const r = xpOf({ workouts: [] })
    expect(r).toMatchObject({ total: 0, level: 1, pct: 0 })
    expect(r.rank.name).toBe('E-Rank')
    expect(r.completeSessions).toBe(0)
  })

  it('falls when the log shrinks — the level describes the log, it does not own it', () => {
    const one = { workouts: [aWorkout()] }
    const two = { workouts: [aWorkout(), aWorkout({ d: '2020-01-01' })] }
    expect(xpOf(two).total).toBeGreaterThan(xpOf(one).total)
    expect(xpOf({ workouts: [] }).total).toBeLessThan(xpOf(one).total)
  })

  it('totals the same whether read once or twice (pure, no accumulation)', () => {
    const S = { workouts: [aWorkout(), aWorkout({ d: '2020-01-01' })] }
    const a = xpOf(S)
    const b = xpOf(S)
    expect(a.total).toBe(b.total)
    expect(a.breakdown).toEqual(b.breakdown)
  })

  it('per-workout XP excludes the session and streak bonuses, by design', () => {
    expect(xpOfWorkout(aWorkout())).toBe(30 + 30 + 24)
  })
})

describe('ranks', () => {
  it('promotes at the tier levels', () => {
    expect(rankOf(1).name).toBe('E-Rank')
    expect(rankOf(4).name).toBe('E-Rank')
    expect(rankOf(5).name).toBe('D-Rank')
    expect(rankOf(10).name).toBe('C-Rank')
    expect(rankOf(20).name).toBe('B-Rank')
    expect(rankOf(35).name).toBe('A-Rank')
    expect(rankOf(50).name).toBe('S-Rank')
    expect(rankOf(75).name).toBe('National Level')
    expect(rankOf(9999).name).toBe('National Level')
  })

  it('always names the next tier, and stops at the top', () => {
    expect(nextRankOf(1).name).toBe('D-Rank')
    expect(nextRankOf(4).name).toBe('D-Rank')
    expect(nextRankOf(5).name).toBe('C-Rank')
    expect(nextRankOf(74).name).toBe('National Level')
    expect(nextRankOf(75)).toBe(null)
  })
})

/* -------------------------------------------------------------- scan ---- */

const D = todayISO()
const scanned = {
  scans: 1,
  scan: { d: D, m: { chest: 3, quadriceps: 2, biceps: 1 } },
  workouts: [],
}

describe('the pre-workout body scan', () => {
  it('cycles fresh -> mild -> sore -> bad -> fresh', () => {
    expect([0, 1, 2, 3].map(cycleSore)).toEqual([1, 2, 3, 0])
    expect(cycleSore(undefined)).toBe(1)   // an unscanned muscle starts at Mild, not Bad
  })

  it('expires by date, not by a timer — a stale map cannot exist', () => {
    expect(scanOf(scanned, D)).toEqual(scanned.scan.m)
    expect(scanOf(scanned, '2020-01-01')).toBe(null)
    expect(scanOf({}, D)).toBe(null)
    expect(scanOf({ workouts: [] }, D)).toBe(null)
  })

  it('flags real soreness worst-first, and keeps the mild stuff as context', () => {
    expect(flagged(scanned, D)).toEqual(['chest', 'quadriceps'])  // biceps at 1 is not flagged
    expect(soreCount(scanned, D)).toBe(3)                         // but it is still recorded
    expect(flagged({}, D)).toEqual([])
  })

  it('warns only where the plan actually loads the muscle', () => {
    expect(clashOf(scanned, { chest: 3, hamstrings: 4 }, D).map(c => c.slug)).toEqual(['chest'])
    expect(clashOf(scanned, { hamstrings: 4 }, D)).toEqual([])
    expect(clashOf({}, { chest: 3 }, D)).toEqual([])
    expect(clashOf(scanned, { quadriceps: 2 }, D).map(c => c.sets)).toEqual([2])
  })
})
