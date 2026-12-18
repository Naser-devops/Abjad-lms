import { useEffect, useRef, useState } from 'react'
import { useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Button from '../../../components/common/Button'
import Card from '../../../components/common/Card'
import Loader from '../../../components/feedback/Loader'
import GeneralError from '../../public/components/GeneralError'
import { rememberSessionRole, signedOut } from '../../auth/authSlice'
import PlacementResult from './PlacementResult'
import { getPlacementQuiz, getPlacementResult, placementMediaUrl, submitPlacement } from './placementApi'

const subjects = ['vocabulary', 'grammar', 'reading', 'listening']

export default function PlacementPage() {
  const { t } = useTranslation('placement', { lng: 'ar' })
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const titleRef = useRef(null)
  const [status, setStatus] = useState('loading')
  const [quiz, setQuiz] = useState(null)
  const [result, setResult] = useState(null)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [retry, setRetry] = useState(0)
  const [errorKey, setErrorKey] = useState('loadError')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      try {
        const saved = await getPlacementResult(controller.signal)
        if (controller.signal.aborted) return
        if (saved.attempt) {
          setResult(saved)
          setStatus('result')
          return
        }
        const data = await getPlacementQuiz(controller.signal)
        if (controller.signal.aborted) return
        setQuiz(data)
        setStatus('ready')
      } catch (error) {
        if (controller.signal.aborted) return
        const code = error.response?.status
        if (code === 401) {
          rememberSessionRole(null)
          dispatch(signedOut('expired'))
        } else if (code === 403) {
          navigate('/access-denied', { replace: true })
        } else {
          setErrorKey(code === 503 ? 'unavailable' : 'loadError')
          setStatus('error')
        }
      }
    }

    load()
    return () => controller.abort()
  }, [dispatch, navigate, retry])

  useEffect(() => {
    if (status === 'quiz') titleRef.current?.focus()
    if (status === 'result') window.scrollTo(0, 0)
  }, [index, status])

  async function finishQuiz() {
    if (submitting) return

    setSubmitting(true)
    setSubmitError('')
    try {
      const data = await submitPlacement(quiz.questions.map(question => ({
        question_id: question.id,
        value: answers[question.id],
      })))
      setResult(data)
      setStatus('result')
    } catch (error) {
      let code = error.response?.status
      if (code === 409) {
        try {
          const saved = await getPlacementResult()
          if (saved.attempt) {
            setResult(saved)
            setStatus('result')
            return
          }
        } catch (resultError) {
          code = resultError.response?.status
        }
      }
      if (code === 401) {
        rememberSessionRole(null)
        dispatch(signedOut('expired'))
      } else if (code === 403) {
        navigate('/access-denied', { replace: true })
      } else {
        setSubmitError(code === 419 ? 'auth:csrfRetry' : 'submitError')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (status === 'result') return <PlacementResult result={result} />

  const question = quiz?.questions[index]
  const total = quiz?.questions.length ?? 0
  const last = index === total - 1
  const audioUrl = placementMediaUrl(question?.audio_url)
  const imageUrl = placementMediaUrl(question?.image_url)
  const options = question?.question_type === 'true_false' ? ['true', 'false'] : question?.options ?? []

  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <header className="rounded-xl bg-(image:--gradient-reading) p-6 text-(--paper) sm:p-8">
        <h1 className="text-2xl text-(--paper) sm:text-4xl">{t('title')}</h1>
        <p className="mt-2">{t('intro')}</p>
      </header>
      {status === 'loading' && <Loader label={t('common:loading')} />}
      {status === 'error' && (
        <GeneralError language="ar" message={t(errorKey)} onRetry={() => {
          setStatus('loading')
          setRetry(count => count + 1)
        }} />
      )}
      {status === 'ready' && (
        <Card className="grid justify-items-start gap-3">
          <h2 className="text-xl">{t('readyTitle')}</h2>
          <p className="text-muted">{t('instructions', { count: total })}</p>
          <Button onClick={() => setStatus('quiz')}>{t('start')}</Button>
        </Card>
      )}
      {status === 'quiz' && (
        <Card className="grid gap-4">
          <div className="flex flex-wrap justify-between gap-2 text-sm text-muted">
            <span>{t('subjects.' + subjects[Math.min(Math.floor(index / 4), 3)])}</span>
            <span>{t('questionCount', { current: index + 1, total })}</span>
          </div>
          <progress className="w-full accent-primary" aria-label={t('progress')} max={total} value={Object.keys(answers).length} />
          <h2 id="placement-question" className="whitespace-pre-line text-lg" tabIndex={-1} ref={titleRef} lang="ar" dir="rtl">
            {question.question_text}
          </h2>
          {imageUrl && <img className="max-h-64 max-w-full rounded-md object-contain" src={imageUrl} alt={t('image')} />}
          {audioUrl && <audio aria-label={t('audio')} className="max-w-full" controls preload="metadata" src={audioUrl} />}
          <div className="grid gap-2" role="radiogroup" aria-labelledby="placement-question">
            {options.map(option => (
              <label key={option} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md border border-control-border px-3 py-2 has-checked:border-primary has-checked:bg-surface-hover">
                <input className="size-5 shrink-0 accent-primary" type="radio" name="placement-answer" value={option}
                  disabled={submitting} checked={answers[question.id] === option}
                  onChange={() => {
                    setAnswers(previous => ({ ...previous, [question.id]: option }))
                    setSubmitError('')
                  }} />
                <span dir="auto" lang={question.question_type === 'mcq' ? 'ar' : undefined}>
                  {question.question_type === 'true_false' ? t(option) : option}
                </span>
              </label>
            ))}
          </div>
          {submitError && <GeneralError language="ar" message={t(submitError)} onRetry={finishQuiz} />}
          <div className="flex flex-wrap justify-between gap-2">
            <Button variant="outline" disabled={index === 0 || submitting} onClick={() => {
              setSubmitError('')
              setIndex(index - 1)
            }}>{t('previous')}</Button>
            <Button
              disabled={!answers[question.id] || Boolean(submitError)}
              loading={submitting}
              onClick={last ? finishQuiz : () => setIndex(index + 1)}
            >
              {t(last ? 'submit' : 'next')}
            </Button>
          </div>
        </Card>
      )}
    </div>
  )
}
