import { useState } from 'react'
import { useStore } from '../store/useStore.js'
import { answerLesson } from '../lib/mind.js'
import { t } from '../lib/i18n.js'
import Icon from './Icon.jsx'

// A lesson, its question, then the explanation. `iso` is the day the answer counts for.
// With `review` the lesson is already understood: the answer is shown and nothing is recorded.
export default function LessonCard({ lesson, iso, review = false, onDone }) {
  const update = useStore(s => s.update)
  const [picked, setPicked] = useState(review ? lesson.answer : null)
  const answered = picked !== null
  const right = picked === lesson.answer

  const pick = i => {
    if (answered) return
    setPicked(i)
    update(s => { answerLesson(s, lesson.id, i, iso) })
    onDone && onDone(i === lesson.answer)
  }

  return <div className="lesson">
    <div className="lesson-t">{lesson.title}</div>
    <p>{lesson.body}</p>
    <div className="lesson-q">{lesson.q}</div>
    <div className="lesson-o">
      {lesson.options.map((o, i) => {
        const mark = answered && (i === lesson.answer ? 'yes' : i === picked ? 'no' : 'off')
        return <button key={i} className={mark || ''} disabled={answered} onClick={() => pick(i)}>
          <span>{o}</span>
          {mark === 'yes' && <><Icon name="check" /><span className="sr">{t('Correct answer')}</span></>}
          {mark === 'no' && <><Icon name="xmark" /><span className="sr">{t('Your answer')}</span></>}
        </button>
      })}
    </div>
    <div aria-live="polite">
      {answered && <>
        {!review && !right && <span className="sr">{t('Correct answer')}: {lesson.options[lesson.answer]}</span>}
        {!review && <div className="lesson-r">{right ? t('Understood') : t('Not quite')}</div>}
        <p>{lesson.why}</p>
        {!right && <p className="dim small">{t('This lesson comes back another day.')}</p>}
      </>}
    </div>
  </div>
}
