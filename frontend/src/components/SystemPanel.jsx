import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { t } from '../lib/i18n.js'
import { todayISO } from '../lib/format.js'
import { effectiveRoutine, streakWeeks } from '../lib/history.js'
import { MUSCLE_NAME, loadOfRoutine } from '../lib/muscles.js'
import { xpOf, xpOfWorkout } from '../lib/xp.js'
import { scannedToday, flagged, clashOf, soreCount } from '../lib/soreness.js'
import { glyphOf } from '../lib/glyphs.js'
import { startFlow, dayOverrideSheet } from '../sheets.jsx'
import { sorenessSheet } from './SystemScan.jsx'
import Icon from './Icon.jsx'

/**
 * The System panel — level, XP and today's quest, all derived on read.
 *
 * The breakdown at the bottom is not decoration. progression.js earned trust by showing
 * the rule behind its suggestion ("a suggestion you can't audit is one you stop
 * trusting"); a level bar that only ever showed a number would be asking for the same
 * trust on no evidence. So every XP source is itemised, and the total is visibly the sum
 * of them.
 */
export default function SystemPanel() {
  const nav = useNavigate()
  const S = useStore(s => s.S)
  const [showAudit, setShowAudit] = useState(false)

  const iso = todayISO()
  const xp = useMemo(() => xpOf(S), [S])

  const routine = effectiveRoutine(S, iso)
  const load = routine ? loadOfRoutine(routine) : {}
  const scanned = scannedToday(S, iso)
  const marks = flagged(S, iso)
  const clash = clashOf(S, load, iso)
  const doneToday = S.workouts.some(w => w.d === iso)
  const todayXp = S.workouts.filter(w => w.d === iso).reduce((n, w) => n + xpOfWorkout(w), 0)

  const questState = S.active ? 'active' : doneToday ? 'done' : routine ? 'due' : 'rest'
  const questText = S.active
    ? t('{0} — in progress', S.active.name)
    : doneToday ? t('Complete')
    : routine ? routine.name
    : t('Rest day')

  const onQuest = () => {
    if (S.active) { nav('/workout'); return }
    if (routine) { startFlow(routine.id); return }
    dayOverrideSheet(iso)
  }

  return <div className="card sys-panel">
    <div className="sys-head">
      <span className="sys-word">{t('System')}</span>
      <span className="sys-rank"><Icon name="crown" style={{ fontSize: 11 }} /> {t(xp.rank.name)}</span>
    </div>

    <div className="sys-level">
      <span className="n">{xp.level}</span>
      <span className="lbl">{t('Level')}</span>
      {xp.streak > 0 && (
        <span className="lbl" style={{ marginLeft: 'auto', color: 'var(--orange)' }}>
          <Icon name="flame" style={{ fontSize: 12 }} /> {xp.streak}w
        </span>
      )}
    </div>

    <div className="sys-bar">
      <div className="fill" style={{ width: (xp.pct * 100).toFixed(1) + '%' }} />
    </div>
    <div className="sys-bar-meta">
      <span>{xp.into} / {xp.span} XP</span>
      <span className="dim">{t('{0} to Lv {1}', xp.toNext, xp.level + 1)}</span>
    </div>
    <div className="sys-bar-meta" style={{ marginTop: 3 }}>
      <span className="dim">{t('{0} XP total', xp.total)}</span>
      {xp.nextRank
        ? <span className="dim">{t('{0} at Lv {1}', t(xp.nextRank.name), xp.nextRank.at)}</span>
        : <span className="dim">{t('Top rank')}</span>}
    </div>

    {/* ---- today's quest: whatever the week's plan already says, not a new schedule ---- */}
    <div className={'sys-quest ' + (questState === 'done' ? 'done' : questState === 'due' || questState === 'active' ? 'due' : '')}
      style={{ marginTop: 12 }} onClick={onQuest}>
      <span className="lrow-i" style={{
        background: questState === 'active' ? 'var(--orange)'
          : questState === 'done' ? 'var(--green)'
          : routine ? 'var(--acc)' : 'var(--surface-3)',
      }}>
        <Icon name={questState === 'active' ? 'timer' : routine ? glyphOf(routine.emoji) : 'moon'} />
      </span>
      <div className="t" style={{ minWidth: 0 }}>
        <div className="lbl2">{t('Daily quest')}</div>
        <div className="ttl">{questText}</div>
      </div>
      {todayXp > 0 && <span className="tag" style={{ color: 'var(--acc)', background: 'var(--acc-soft)' }}>+{todayXp}</span>}
      <Icon name="chevronRight" className="chev" />
    </div>

    {/* ---- pre-workout body scan ---- */}
    <div className="sys-scan-row" style={{ marginTop: 8 }} onClick={() => sorenessSheet()}>
      <span className="lrow-i"><Icon name="figureStrength" /></span>
      <div className="t" style={{ minWidth: 0 }}>
        <div className="lbl2">{t('Body scan')}</div>
        <div className="ttl">
          {!scanned
            ? t('Not scanned today')
            : marks.length
              ? <span className="flag">{t('{0} flagged', marks.length)}</span>
              : <span className="clear">{t('Nothing flagged')}</span>}
        </div>
      </div>
      <Icon name="chevronRight" className="chev" />
    </div>

    {scanned && marks.length > 0 && (
      <div className="sys-flags" style={{ marginTop: 8 }}>
        {marks.map(k =>
          <span key={k} className="sys-flag hard">{t(MUSCLE_NAME[k])}</span>
        )}
      </div>
    )}

    {!!clash.length && (
      <div className="sys-clash" style={{ marginTop: 10 }}>
        <Icon name="flame" />
        <span>
          {t('Today works {0} — marked sore. Lighter loads there are the honest call.',
            clash.map(c => t(MUSCLE_NAME[c.slug])).join(', '))}
        </span>
      </div>
    )}

    {/* ---- the audit ---- */}
    <button className="btn xs" data-nodrag style={{ marginTop: 12 }}
      onClick={() => setShowAudit(v => !v)}>
      <Icon name={showAudit ? 'chevronLeft' : 'chevronRight'} />
      {showAudit ? t('Hide the maths') : t('How is this counted?')}
    </button>

    {showAudit && <div className="sys-src">
      <span className="h">{t('Derived from your log')}</span>
      <span>{t('Sets logged')}</span><span className="v">{xp.breakdown.sets}</span>
      <span>{t('Reps & holds')}</span><span className="v">{xp.breakdown.work}</span>
      <span>{t('Effort near failure')}</span><span className="v">{xp.breakdown.effort}</span>
      <span>{t('Completed sessions')}</span><span className="v">{xp.breakdown.completion}</span>
      <span>{t('Week streak')}</span><span className="v">{xp.breakdown.streak}</span>
      <span style={{ color: 'var(--label)' }}>{t('Total')}</span><span className="v">{xp.total}</span>
      <span className="h" style={{ marginTop: 9 }}>{t('What this means')}</span>
      <span className="h" style={{ letterSpacing: 0, textTransform: 'none', color: 'var(--label-2)', fontWeight: 400, lineHeight: 1.4 }}>
        {t('Nothing here is stored — it is recomputed from your workouts every time you look, so correcting a past set re-levels you honestly. Deleting a workout will lower it, because the level describes the log rather than owning it.')}
      </span>
    </div>}

    <div className="sys-bar-meta" style={{ marginTop: 10 }}>
      <span className="dim">{t('{0} workouts · {1} sets', xp.sessions, xp.totalSets)}</span>
      <span className="dim">{t('{0} perfect', xp.completeSessions)}</span>
    </div>
  </div>
}
