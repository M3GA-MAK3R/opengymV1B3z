import { useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { t } from '../lib/i18n.js'
import { todayISO } from '../lib/format.js'
import { effectiveRoutine } from '../lib/history.js'
import { MUSCLES, MUSCLE_NAME, loadOfRoutine } from '../lib/muscles.js'
import { SORE_NAME, SORE_BLOCK, scanOf, cycleSore } from '../lib/soreness.js'
import BodyMap from './BodyMap.jsx'
import Icon from './Icon.jsx'
import { Button } from './ui.jsx'

/**
 * Open the pre-workout scan as a sheet.
 *
 *   sorenessSheet()                              — from Home, dismissable
 *   sorenessSheet({ required: true, onDone })    — mid start-flow, locked
 *
 * `required` mirrors bwSheet's own required flag: the sheet cannot be swiped or
 * backdrop-dismissed, so the start flow always gets its continuation. The caller
 * is still expected to guard onDone for double-fires.
 */
export function sorenessSheet(opts = {}) {
  return useUI.getState().openSheet(
    close => <SystemScan {...opts} close={close} />,
    { locked: !!opts.required }
  )
}

/**
 * The scan itself: tap a muscle to cycle Fresh → Mild → Sore → Bad → Fresh.
 *
 * Soreness is drawn as a stroke and training load as a fill, two channels on one
 * silhouette — so a muscle can be heavily worked and fully recovered, or barely
 * worked and wrecked, and the map says both. The plan's own load is shown behind it
 * so the answer is informed rather than memory-testing.
 */
export default function SystemScan({ close, required = false, onDone, onSkip }) {
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const toast = useUI(s => s.toast)

  const [m, setM] = useState(() => ({ ...(scanOf(S) || {}) }))
  const [showPlan, setShowPlan] = useState(true)

  const routine = effectiveRoutine(S, todayISO())
  const load = routine ? loadOfRoutine(routine) : {}
  const marked = MUSCLES.filter(k => (m[k] || 0) > 0)
  const bad = MUSCLES.filter(k => (m[k] || 0) >= SORE_BLOCK)
  const clash = bad.filter(k => (load[k] || 0) > 0)

  const tap = slug => setM(prev => {
    const n = cycleSore(prev[slug])
    const next = { ...prev }
    if (n) next[slug] = n
    else delete next[slug]
    return next
  })

  const save = () => {
    // Saving an empty map is a real answer — "I scanned and nothing hurts" — and it must
    // count as scanned, or the prompt nags someone who has already answered it.
    update(s => { s.scan = { d: todayISO(), m } })
    toast(bad.length ? t('{0} flagged for today', bad.length) : t('Scan logged — nothing flagged'))
    close()
    if (onDone) onDone()
  }

  // Skipping deliberately does NOT record a scan: nothing was answered, so the prompt
  // should still be waiting later. It only ever continues the flow.
  const skip = () => {
    close()
    if (onSkip) onSkip()
    else if (onDone) onDone()
  }

  return <>
    <h3>{t('Body scan')}</h3>
    <div className="muted small" style={{ marginBottom: 10 }}>
      {t('Tap where you are sore. The System reads this against today’s session — it never blocks one.')}
    </div>

    {routine && (
      <div className="row between" style={{ marginBottom: 8 }}>
        <span className="small muted">{t('Today: {0}', routine.name)}</span>
        <button className="btn xs" data-nodrag onClick={() => setShowPlan(v => !v)}>
          <Icon name="target" /> {showPlan ? t('Hide plan') : t('Show plan')}
        </button>
      </div>
    )}

    <BodyMap
      load={showPlan ? load : {}}
      body={S.body}
      sore={m}
      onMuscle={tap}
      className="editing"
    />

    <div className="sys-legend" style={{ marginTop: 10 }}>
      <span className="sw s0" /> {t(SORE_NAME[0])}
      <span className="sw s1" /> {t(SORE_NAME[1])}
      <span className="sw s2" /> {t(SORE_NAME[2])}
      <span className="sw s3" /> {t(SORE_NAME[3])}
    </div>

    {!!marked.length && (
      <div className="sys-flags" style={{ marginTop: 10 }}>
        {marked.map(k =>
          <span key={k} className={'sys-flag' + ((m[k] || 0) >= SORE_BLOCK ? ' hard' : '')}>
            {t(MUSCLE_NAME[k])}
          </span>
        )}
      </div>
    )}

    {!!clash.length && (
      <div className="sys-clash" style={{ marginTop: 10 }}>
        <Icon name="flame" />
        <span>
          {t('Today works {0}, which you marked sore. Consider a lighter load there.',
            clash.map(k => t(MUSCLE_NAME[k])).join(', '))}
        </span>
      </div>
    )}

    <div style={{ height: 14 }} />
    <Button variant="primary" icon="done" onClick={save}>{t('Save scan')}</Button>
    <div style={{ height: 8 }} />
    <Button icon="chevronRight" onClick={skip}>
      {required ? t('Skip — start the workout') : t('Cancel')}
    </Button>
  </>
}
