import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import {
  magicOf, sealOf, levelOf, chargesOf, telekinesisOf, understoodCount, flightSolved, BASICS, BASIC_OF, READY_AT, LEVELS
} from '../lib/magic.js'
import { trySolve } from '../lib/mind.js'
import { LESSONS, PROBLEMS } from '../lib/magic-lessons.js'
import { BASIC_NAME, LEVEL_NAME, MOVE_NAME } from '../lib/magic-names.js'
import { fmtDate, fmtNum, todayISO } from '../lib/format.js'
import { t } from '../lib/i18n.js'
import { Button, Row, Section } from '../components/ui.jsx'
import Icon from '../components/Icon.jsx'
import Seal from '../components/Seal.jsx'
import LessonCard from '../components/LessonCard.jsx'

const SHOWN = 12
const FED_BY = Object.fromEntries(Object.entries(BASIC_OF).map(([m, b]) => [b, m]))
const LEVEL_TEXT = {
  novice: 'You can feel the forces and move what your own body can lift.',
  adept: 'Every lesson you understand multiplies your strength.',
  expert: 'You can combine the basics into something new.',
  hakai: 'You can break a seal down in order to rebuild it.'
}

const openSheet = render => useUI.getState().openSheet(render)

function SealSheet({ seal, hakai }) {
  const [broken, setBroken] = useState(false)
  return <div style={{ textAlign: 'center' }}>
    <h3>{t(MOVE_NAME[seal.movement] || 'Unknown')} · {fmtDate(seal.d, true)}</h3>
    <Seal seal={seal} size={220} broken={broken} animate={!broken} />
    <div className="muted small" style={{ marginBottom: 14 }}>{t('{0} of {1} sets done', seal.sets, seal.planned)}</div>
    {hakai && <Button variant={broken ? 'primary' : 'plain'} onClick={() => setBroken(!broken)}>{broken ? t('Rebuild it') : t('Break it down')}</Button>}
  </div>
}

function ProblemSheet({ problem, close }) {
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const charges = chargesOf(S)
  const [pair, setPair] = useState([])
  const [failed, setFailed] = useState(false)
  const toggle = b => {
    setFailed(false)
    setPair(pair.includes(b) ? pair.filter(x => x !== b) : [...pair, b].slice(-2))
  }
  const go = () => {
    let ok = false
    update(s => { ok = trySolve(s, problem.id, ...pair) })
    if (ok) close(); else setFailed(true)
  }
  return <>
    <h3>{problem.title}</h3>
    <p className="muted">{problem.fact}</p>
    <h4 className="sec">{t('Choose two basics to combine')}</h4>
    <div className="basic-pick">
      {BASICS.map(b => {
        const ready = charges[b] >= READY_AT
        return <button key={b} className={'chip' + (pair.includes(b) ? ' on' : '')} disabled={!ready} aria-pressed={pair.includes(b)} onClick={() => toggle(b)}>
          {t(BASIC_NAME[b])}{!ready && ` ${charges[b]}/${READY_AT}`}</button>
      })}
    </div>
    <div aria-live="polite">{failed && <p style={{ margin: '0 0 14px', lineHeight: 1.4 }}>{problem.wrong}</p>}</div>
    <Button variant="primary" disabled={pair.length < 2} onClick={go}>{t('Try it')}</Button>
  </>
}

// "2 more training days · 1 more lesson" — only what is actually still missing.
function remaining(n) {
  return [
    n.days > 0 && t(n.days === 1 ? '{0} more training day' : '{0} more training days', n.days),
    n.lessons > 0 && t(n.lessons === 1 ? '{0} more lesson' : '{0} more lessons', n.lessons),
    n.flight && t('solve the Mach 5 flight'),
    n.deload && t('understand the deload')
  ].filter(Boolean).join(' · ')
}

export default function Grimoire() {
  const nav = useNavigate()
  const S = useStore(s => s.S)
  const [all, setAll] = useState(false)
  const m = magicOf(S)
  const level = useMemo(() => levelOf(S), [S])
  const charges = useMemo(() => chargesOf(S), [S])
  const seals = useMemo(() => S.workouts.map(sealOf).reverse(), [S.workouts])
  const known = LESSONS.filter(l => m.answers[l.id]?.ok)
  const power = telekinesisOf(S)
  const expert = level.key === 'expert' || level.key === 'hakai'
  const rank = LEVELS.findIndex(l => l.key === level.key)

  return <div className="narrow">
    <div className="hdr">
      <button className="iconbtn" onClick={() => nav('/home')} aria-label={t('Home')}><Icon name="chevronLeft" /></button>
      <div style={{ flex: 1, marginLeft: 10 }}><h1>{t('Grimoire')}</h1></div>
    </div>

    <div className="card">
      <div className="big">{t(LEVEL_NAME[level.key])}</div>
      <div className="muted" style={{ marginTop: 4, lineHeight: 1.4 }}>{t(LEVEL_TEXT[level.key])}</div>
      <div className="lvl" aria-hidden="true">{LEVELS.map((l, i) => <i key={l.key} className={i <= rank ? 'on' : ''} />)}</div>
      {level.next && <div className="small"><b>{t('Next: {0}', t(LEVEL_NAME[level.next.key]))}</b> <span className="muted">{remaining(level.next)}</span></div>}
      <div className="dim small" style={{ marginTop: 6 }}>{t('Up to four training days a week count, so rest never holds you back.')}</div>
    </div>

    <Section title={t('Powers')} footer={t('A basic is ready after {0} charges. Each seal charges the movements you gave three sets or more.', READY_AT)}>
      <Row icon="bolt" iconTint="var(--orange)" title={t('Telekinesis')}
        subtitle={power ? t('From your best lift that met its target') : t('Finish a weighted lift to wake it')}
        value={power ? `${fmtNum(power)} ${S.unit}` : '—'} />
      {BASICS.map(b => <Row key={b} title={t(BASIC_NAME[b])}
        subtitle={b === 'breath' ? t('Cardio or breathing') : b === 'steady' ? t('Core or rehearsing') : t(MOVE_NAME[FED_BY[b]])}
        value={charges[b] >= READY_AT ? t('Ready') : `${charges[b]} / ${READY_AT}`} accessory={charges[b] >= READY_AT ? 'check' : 'none'} />)}
    </Section>

    <Section title={t('Mind training')}>
      <Row icon="moon" iconTint="var(--indigo)" title={t('Train your mind')} subtitle={t('Study, breathe or rehearse')} accessory="chevron" onClick={() => nav('/mind')} />
    </Section>

    <h2 className="sect-t">{t('Seals')}</h2>
    {seals.length ? <>
      <div className="seal-grid">
        {(all ? seals : seals.slice(0, SHOWN)).map((s, i) => (
          <button key={s.id || i} onClick={() => openSheet(() => <SealSheet seal={s} hakai={level.key === 'hakai'} />)}>
            <Seal seal={s} size={84} /><span className="small muted">{fmtDate(s.d)}</span>
          </button>))}
      </div>
      {!all && seals.length > SHOWN && <Button onClick={() => setAll(true)}>{t('Show all {0}', seals.length)}</Button>}
    </> : <div className="card muted small">{t('Finish a workout to draw your first seal.')}</div>}

    <Section className="after-seals" title={t('Lessons understood: {0} of {1}', understoodCount(S), LESSONS.length)}
      footer={t('New lessons come after workouts and from Study.')}>
      {known.length ? known.map(l => <Row key={l.id} title={l.title} accessory="chevron"
        onClick={() => openSheet(() => <LessonCard lesson={l} iso={todayISO()} review />)} />)
        : <Row title={t('No lessons yet')} />}
    </Section>

    <Section title={t('Mach 5 flight')} footer={!expert ? t('Opens at Expert. Five problems stand between you and the speed.')
      : flightSolved(S) ? t('You fly at Mach 5, and nothing you forgot can hurt you.') : t('Combine two basics to solve each problem. There is more than one answer.')}>
      {PROBLEMS.map(p => {
        const pair = m.solved[p.id]
        return <Row key={p.id} icon={!expert ? 'lock' : pair ? 'check' : 'rocket'} iconTint={!expert ? 'var(--grey)' : pair ? 'var(--acc)' : 'var(--orange)'}
          title={p.title} subtitle={pair ? pair.map(b => t(BASIC_NAME[b])).join(' + ') : null}
          accessory={expert && !pair ? 'chevron' : 'none'}
          onClick={expert && !pair ? () => openSheet(close => <ProblemSheet problem={p} close={close} />) : undefined} />
      })}
    </Section>
  </div>
}
