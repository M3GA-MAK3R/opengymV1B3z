import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { completeMind, mindDone, nextLesson, suggestMind, MINDS } from '../lib/mind.js'
import { lastLiftOf } from '../lib/magic.js'
import { MIND_NAME } from '../lib/magic-names.js'
import { exOr } from '../lib/exercises.js'
import { todayISO } from '../lib/format.js'
import { useWakeLock } from '../lib/wakelock.js'
import { t } from '../lib/i18n.js'
import { Button, Row, Section } from '../components/ui.jsx'
import LessonCard from '../components/LessonCard.jsx'

const ICON = { study: 'book', breathe: 'wind', rehearse: 'sparkles' }
const TINT = { study: 'var(--indigo)', breathe: 'var(--teal)', rehearse: 'var(--purple)' }
const WHAT = {
  study: 'One short lesson and a question. Raises your understanding.',
  breathe: 'Two minutes of slow breathing. Charges Breath.',
  rehearse: 'Picture five clean reps of a lift you know. Charges Steady.'
}

/* ---------- breathe ---------- */
const IN = 4, CYCLE = 10, CYCLES = 12

function Breathe({ onDone }) {
  const [start] = useState(Date.now)
  const [now, setNow] = useState(start)
  const sec = (now - start) / 1000
  const over = sec >= CYCLE * CYCLES
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 200)
    return () => clearInterval(id)
  }, [])
  useEffect(() => { if (over) onDone() }, [over])
  const inhale = sec % CYCLE < IN
  // the ring needs one small frame before it can grow into the first breath
  const grown = inhale && now > start
  return <div className="mind-stage">
    <div className={'breath' + (grown ? ' in' : '')}><i /><span aria-live="polite">{inhale ? t('Breathe in') : t('Breathe out')}</span></div>
    <div className="muted">{t('Breath {0} of {1}', Math.min(CYCLES, Math.floor(sec / CYCLE) + 1), CYCLES)}</div>
    <p className="muted small">{t('Keep it easy. If you feel dizzy, stop and breathe normally.')}</p>
  </div>
}

/* ---------- rehearse ---------- */
const STEPS = [
  ['Settle', 'Sit or lie down and close your eyes when you are ready. Take one slow breath.'],
  ['See the place', 'Picture where you train. Notice the light, the sounds and the floor under your feet.'],
  ['Set up', 'Take your position for {0}. Feel your grip, your stance and your body getting tight.'],
  ['Five clean reps', 'Do five reps of {0} in your mind, at real speed. Feel each one start, move and finish well.'],
  ['Finish', 'Put the weight down. Remember how the best rep felt, and take that to your next session.']
]
function Rehearse({ lift, onDone }) {
  const [i, setI] = useState(0)
  const [title, text] = STEPS[i]
  const last = i === STEPS.length - 1
  return <div className="mind-stage">
    <div className="muted small">{i + 1} / {STEPS.length}</div>
    <h2 className="mind-t">{t(title)}</h2>
    <p>{t(text, lift)}</p>
    <Button variant="primary" onClick={() => (last ? onDone() : setI(i + 1))}>{last ? t('Done') : t('Next')}</Button>
    <p className="muted small">{t('Picturing a lift supports practice. It does not replace it.')}</p>
  </div>
}

export default function Mind() {
  const nav = useNavigate()
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  // { kind, day, lesson } — the day is fixed when the training starts, so crossing midnight
  // halfway through still counts for the evening it began.
  const [run, setRun] = useState(null)
  const [result, setResult] = useState(null)   // 'counted' | 'practice'
  // the app shell already holds the lock while a workout is running
  useWakeLock(run?.kind === 'breathe' && !result && !S.active && S.keepAwake !== false)

  const today = todayISO()
  const done = mindDone(S, today)
  const lesson = nextLesson(S, today)
  const first = suggestMind(S, today)
  const order = [first, ...MINDS.filter(k => k !== first)]

  const start = kind => { setResult(null); setRun({ kind, day: today, lesson: kind === 'study' ? lesson : null }) }
  const finish = () => {
    let counted = false
    update(s => { counted = completeMind(s, run.kind, run.day, run.lesson?.id) })
    setResult(counted ? 'counted' : 'practice')
  }
  const lift = lastLiftOf(S)
  const back = () => { if (run) { setRun(null); setResult(null) } else nav('/home') }

  return <div className="narrow">
    <div className="hdr">
      <Button className="mind-back" size="sm" icon="chevronLeft" onClick={back}>{run ? t('Back') : t('Home')}</Button>
      <div style={{ flex: 1 }}><h1>{run ? t(MIND_NAME[run.kind]) : t('Mind training')}</h1></div>
    </div>

    {!run && <>
      <Section title={done ? t('Done for today') : t('Pick one for today')}
        footer={done ? t('Today’s training has counted. You can still practise, and a new one waits tomorrow.') : t('One counts each day. Skipping a day costs nothing.')}>
        {order.map((k, i) => {
          // one lesson a day here: a second would be learned without counting
          const off = k === 'study' && (done || !lesson)
          return <Row key={k} icon={ICON[k]} iconTint={TINT[k]} title={t(MIND_NAME[k])}
            subtitle={k === 'study' && !lesson ? t('No new lesson right now.') : t(WHAT[k])}
            value={!done && i === 0 ? t('Suggested') : null}
            accessory={off ? 'none' : 'chevron'} onClick={off ? undefined : () => start(k)} />
        })}
      </Section>
      <Button icon="book" onClick={() => nav('/grimoire')}>{t('Open the Grimoire')}</Button>
    </>}

    {run && !result && run.kind === 'breathe' && <div className="card"><Breathe onDone={finish} /></div>}
    {run && !result && run.kind === 'rehearse' && <div className="card"><Rehearse lift={lift ? exOr(lift).n : t('bodyweight squat')} onDone={finish} /></div>}
    {run?.lesson && <div className="card"><LessonCard lesson={run.lesson} iso={run.day} onDone={finish} /></div>}

    {result && <div className="card mind-end" role="status">
      <b>{result === 'counted' ? t('Mind training complete') : t('Good practice')}</b>
      <div className="muted small">{result === 'practice' ? t('Today’s training had already counted.')
        : run.kind === 'breathe' ? t('+1 Breath charge')
          : run.kind === 'rehearse' ? t('+1 Steady charge') : t('See you after your next workout or rest day.')}</div>
      <Button variant="primary" onClick={() => nav('/grimoire')}>{t('Open the Grimoire')}</Button>
    </div>}
  </div>
}
