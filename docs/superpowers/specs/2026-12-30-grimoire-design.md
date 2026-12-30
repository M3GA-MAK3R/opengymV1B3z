# Grimoire: a magic system for openGym

## Why

The app gets boring in two places: right after a workout, and on rest days. The Grimoire puts
something worth opening in both, and makes that thing *understanding training*, not points.
The idea comes from magic that is a readable language anyone can learn, with power limited by
how well you understand it. All names and symbols are our own.

## Goals

- Finishing a workout ends in something personal: a seal drawn from that session, and one lesson.
- Rest days have a 2–5 minute **mind training** that moves you forward without exercise.
- Levels need training *and* understanding. Neither alone is enough.

## Non-goals

Leaderboards, social features, currency, AI-written lessons, drawing seals by hand, any server change.

## Anti-goals (these would make it a failure)

- Rewarding training through pain, skipped rest, or loads beyond the plan.
- Guilt: no mind-training streaks, lost levels or "you missed a day".
- Changing any training target. The progression engine never reads magic state.

## How it works

**Optional.** Off until switched on in Settings or from one dismissible card on Home.

**Seals.** Each finished workout is a seal, worked out from the log. Nothing extra is stored,
so past workouts get seals too, and correcting a log corrects its seal.

| Part of the seal | Comes from |
|---|---|
| Sigil (centre) | the movement with the most completed sets |
| Signs (around it) | sets, reps or time, and effort when it was logged |
| Ring | completed ÷ planned sets; missing sets leave a gap |

**Movements and the basic each one charges**

| Movement | Basic | Movement | Basic |
|---|---|---|---|
| Push | Force | Carry | Hold |
| Pull | Draw | Core | Steady |
| Squat | Lift | Cardio | Breath |
| Hinge | Burst | | |

A basic is *ready* after 3 charges. A seal gives one charge to its sigil's basic
and to every other movement that got 3 or more completed sets, so a squat-first full-body
program charges all of its movements.

**Lessons.** 16 short lessons, each with one applied question and an explanation. A correct
answer marks it understood, for good. A wrong one shows why and can be retried the next day.
After a workout, the lesson is picked to match what happened in it.

**Mind training (rest days).** One counts per day; more are allowed but earn nothing extra.

| Kind | What you do | Earns |
|---|---|---|
| Study | a lesson and its question | understanding |
| Breathe | 2 minutes of slow breathing with a moving ring (4 s in, 6 s out) | a Breath charge |
| Rehearse | picture 5 clean reps of a lift you train, step by step | a Steady charge |

The app suggests one, rotating between them, and the others stay available. Rehearse says
plainly that imagery supports practice and does not replace it.

**Levels**

| Level | Training days | Lessons | Also | Power |
|---|---|---|---|---|
| Novice | 0 | 0 | | Telekinesis equal to your best completed lift |
| Adept | 8 | 5 | | that lift × (1 + 0.1 per lesson understood) |
| Expert | 20 | 10 | | the Mach 5 challenge opens |
| Hakai | 36 | 14 | Mach 5 solved, "Deload" understood | can invert a seal: break down to rebuild |

At most **4 training days per calendar week** count, so training more never levels you faster.
Telekinesis only reads sessions that met what the app prescribed, up to the prescribed weight, so overreaching earns nothing. Old
or imported sessions that never saved a target are taken as logged.

**Mach 5 challenge.** Five problems. Pair two ready basics to solve each; every problem has
several answers, and a wrong pair explains what goes wrong.

| Problem | Fact | Pairs that work |
|---|---|---|
| Push | ~1,700 m/s takes about a minute at 3 g | Lift+Burst, Force+Burst, Lift+Force |
| Debris | a 1 g insect hits like a rifle bullet | Force+Hold, Force+Steady, Draw+Force |
| Heat | the air ahead passes 1,000 °C | Force+Breath, Hold+Breath, Draw+Breath |
| Air | you need a calm pocket to breathe | Breath+Hold, Breath+Steady |
| Turning | a 5 g turn is about 120 km wide | Draw+Steady, Breath+Draw, Lift+Steady |

No problem depends on Hold, because the library has only two carries. Breath can be charged
entirely by breathing, so nobody is locked out for not doing cardio.

## Where it appears

- **Finish screen:** the seal and "Today's lesson" sit under the existing summary.
- **Home, rest day:** a "Mind training" card, replaced by a quiet "done for today" once complete.
- **Grimoire screen**, opened from Home: level and what's next, powers, seals, lessons, Mach 5.
- **Settings:** a switch. Off hides everything and keeps progress.

## Constraints

- No new dependencies. Training logic is pure functions in `src/lib` with tests beside it.
- Works offline, as a guest, and in the Android build.
- Interface text in all 11 locale files. **Lesson text is English only in this version.**
- Magic state is never sent to the AI Coach.
- Moving elements respect the system's reduced-motion setting.
- Lessons are general education, not medical advice; the pain lesson says to stop and get it checked.

## Approaches

1. **Working out seals from the log (chosen).** Fits how progression already works; nothing drifts;
   history counts from day one. Recalculated when shown, which is cheap for these sizes.
2. **Saving XP and seals as they are earned.** Simple reads, but drifts when a log is corrected and
   needs a migration for existing users.
3. **A separate mini-game.** Most freedom, but detached from the training it should explain.

The after-workout direction was approved in conversation. Approach 1, the numbers, the names and
the three kinds of mind training are the designer's calls, open to correction.
