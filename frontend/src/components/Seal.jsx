import { t } from '../lib/i18n.js'
import { MOVE_NAME } from '../lib/magic-names.js'

// One stroke-drawn sigil per movement, on a 48-unit square centred on the origin.
const SIGIL = {
  push: 'M0 20V-18M-13-5 0-18 13-5M-18 20H18',
  pull: 'M0-20V18M-13 5 0 18 13 5M-18-20H18',
  squat: 'M-18-16H18M-12-16V-2L0 10 12-2V-16M0 10V20',
  hinge: 'M-18 18H18M-14 18V-2A14 14 0 0 1 14-2M7-9 14-2 21-9',
  carry: 'M-16-18V18M16-18V18M-16 0H16M-22 18H-10M10 18H22',
  core: 'M0-21 18 0 0 21-18 0ZM0-9 8 0 0 9-8 0Z',
  cardio: 'M-21 6C-14-14-7-14 0 6S14 26 21 6M-21-8C-14-28-7-28 0-8S14 12 21-8'
}
const MAX_TICKS = 24
const RING = 88

// The closer the sets came to the limit, the more marks sit under the sigil.
const effortMarks = rir => (rir == null ? 0 : rir <= 1 ? 3 : rir <= 3 ? 2 : 1)

// Reps per set, or for timed work its length: a bead per 10 s of a hold, per 5 min of cardio.
function beadsOf({ sets, reps, sec }) {
  if (!sets) return 0
  if (reps) return Math.round(reps / sets)
  const each = sec / sets
  return Math.round(each / (each < 300 ? 10 : 300))
}

/**
 * A finished workout drawn as a seal (see sealOf). The ring closes by the share of planned sets
 * that were done, ticks count the sets, beads the average reps or time, marks the effort.
 * `broken` draws it inverted and shattered — the Hakai state.
 */
export default function Seal({ seal, size = 160, animate = false, broken = false }) {
  const { movement, sets, planned, ring, effort } = seal
  const ticks = Math.min(MAX_TICKS, sets)
  const beads = Math.min(MAX_TICKS, beadsOf(seal))
  const marks = effortMarks(effort)
  const around = (n, i) => `rotate(${(360 / n) * i})`
  return (
    <svg className={'seal' + (animate ? ' closing' : '') + (broken ? ' broken' : '')} width={size} height={size} viewBox="-100 -100 200 200" role="img"
      aria-label={t('{0} seal, {1} of {2} sets', t(MOVE_NAME[movement] || 'Unknown'), sets, planned)}>
      <circle className="seal-track" r={RING} />
      {ring > 0 && <circle className="seal-ring" r={RING} pathLength="100" transform="rotate(-90)"
        strokeDasharray={broken ? '7 3' : `${ring * 100} 100`} style={{ '--ring': ring * 100 }} />}
      <g className="seal-signs">
        {Array.from({ length: ticks }, (_, i) => <path key={i} d="M0-80V-69" transform={around(ticks, i)} />)}
        <circle r="60" className="seal-inner" />
        {Array.from({ length: beads }, (_, i) => <circle key={i} className="seal-bead" cy="-52" r="2.4" transform={around(beads, i)} />)}
      </g>
      <g className="seal-sigil">
        {SIGIL[movement] ? <path d={SIGIL[movement]} transform="translate(0 -4)" /> : <circle r="5" className="seal-bead" />}
        {Array.from({ length: marks }, (_, i) => <path key={i} d="M-3 34 0 38 3 34" transform={`translate(${(i - (marks - 1) / 2) * 10} -1)`} />)}
      </g>
    </svg>
  )
}
