import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Button from '../../../../components/common/Button'
import Radio from '../../../../components/forms/Radio'

export default function ExercisePreview({ questions }) {
  const { t } = useTranslation('exercises')
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState('')
  const [checked, setChecked] = useState(false)
  const [score, setScore] = useState(0)
  const question = questions[index]
  const correct = answer === question?.correct_answer?.value

  function checkAnswer() {
    if (!answer || checked) return
    setChecked(true)
    if (correct) setScore(v => v + 1)
  }
  function next() {
    setIndex(v => v + 1)
    setAnswer('')
    setChecked(false)
  }
  function restart() {
    setIndex(0); setAnswer(''); setChecked(false); setScore(0)
  }

  // Instructor preview uses saved answer keys and never submits an attempt.
  if (!question) return <div className="space-y-4 text-center">
    <h3>{t('summary')}</h3><p className="text-2xl font-semibold text-primary">{t('score', { score, total: questions.length })}</p>
    <Button onClick={restart}>{t('restart')}</Button>
  </div>
  const options = question.question_type === 'true_false' ? ['true', 'false'] : question.options
  return <div className="space-y-4">
    <p className="text-muted">{t('previewNotice')}</p>
    <p>{t('progress', { current: index + 1, total: questions.length })}</p>
    <h3 dir="auto" className="whitespace-pre-wrap">{question.question_text}</h3>
    <fieldset className="space-y-2">
      <legend className="sr-only">{t('chooseAnswer')}</legend>
      {options.map(option => <Radio key={option} name="preview-answer" value={option}
        label={question.question_type === 'true_false' ? t(option) : option} checked={answer === option}
        disabled={checked} onChange={() => setAnswer(option)} />)}
    </fieldset>
    {checked && <div role="status" className={'rounded-sm border p-3 ' + (correct ? 'border-success text-success' : 'border-error text-error')}>
      <strong>{t(correct ? 'correct' : 'incorrect')}</strong>
      {question.explanation && <p dir="auto" className="mt-2 whitespace-pre-wrap text-text">{question.explanation}</p>}
    </div>}
    <div className="flex justify-end">
      {checked ? <Button onClick={next}>{t(index === questions.length - 1 ? 'finish' : 'common:next')}</Button> :
        <Button onClick={checkAnswer} disabled={!answer}>{t('check')}</Button>}
    </div>
  </div>
}
