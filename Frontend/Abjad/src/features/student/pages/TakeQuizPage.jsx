import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Button from '../../../components/common/Button'
import Card from '../../../components/common/Card'
import PageHeader from '../../../components/common/PageHeader'
import ConfirmDialog from '../../../components/feedback/ConfirmDialog'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import Loader from '../../../components/feedback/Loader'
import QuestionCard from '../components/QuestionCard'
import QuizProgress from '../components/QuizProgress'
import { clearDraft, restoreDraft, saveDraft } from '../utils/quizDraft'
import { getQuiz, getQuizAttempts, startQuiz, submitQuiz } from '../api/quizzes'

export default function TakeQuizPage() {
  const { t } = useTranslation()
  const accountId = useSelector(state => state.auth.account?.id)
  const { courseId, quizId } = useParams()
  const navigate = useNavigate()
  const resultsPath = '/student/courses/' + courseId + '/quizzes/' + quizId + '/results'
  const [quiz, setQuiz] = useState(null)
  const [attemptCount, setAttemptCount] = useState(0)
  const [lastAttemptNumber, setLastAttemptNumber] = useState(0)
  const [loading, setLoading] = useState(true)
  const [starting, setStarting] = useState(false)
  const [deadline, setDeadline] = useState(null)
  const [seconds, setSeconds] = useState(null)
  const [started, setStarted] = useState(false)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [errorKey, setErrorKey] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [uncertain, setUncertain] = useState(false)
  const [checking, setChecking] = useState(false)
  const [reload, setReload] = useState(0)
  const routeKey = accountId + ':' + courseId + ':' + quizId
  const [previousRoute, setPreviousRoute] = useState(routeKey)
  const mounted = useRef(true)
  const requestVersion = useRef(0)
  const submissionLock = useRef(false)
  const checkLock = useRef(false)

  if (previousRoute !== routeKey) {
    setPreviousRoute(routeKey)
    setQuiz(null)
    setAttemptCount(0)
    setLastAttemptNumber(0)
    setLoading(true)
    setStarted(false)
    setStarting(false)
    setDeadline(null)
    setSeconds(null)
    setIndex(0)
    setAnswers({})
    setErrorKey('')
    setConfirmOpen(false)
    setSubmitting(false)
    setUncertain(false)
    setChecking(false)
  }

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      requestVersion.current += 1
      submissionLock.current = false
      checkLock.current = false
    }
  }, [accountId, courseId, quizId])

  useEffect(() => {
    let active = true
    async function loadQuiz() {
      try {
        const data = await getQuiz(courseId, quizId)
        if (!active) return
        const history = await getQuizAttempts(courseId, quizId)
        if (!active) return
        setQuiz(data)
        setAttemptCount(history.total)
        let lastNumber = history.total
        for (const attempt of history.data) {
          if (attempt.attempt_number > lastNumber) lastNumber = attempt.attempt_number
        }
        setLastAttemptNumber(lastNumber)
      } catch (error) {
        if (!active) return
        const status = error.response?.status
        if (status === 401 || status === 419) setErrorKey('validation:quizSignIn')
        else if (status === 403) setErrorKey('validation:quizAccess')
        else if (status === 404) setErrorKey('validation:quizNotFound')
        else if (status === 503) setErrorKey('validation:quizUnavailable')
        else if (!error.response) setErrorKey('validation:quizNetwork')
        else setErrorKey('validation:quizLoadFailed')
      } finally {
        if (active) setLoading(false)
      }
    }
    loadQuiz()
    return () => { active = false }
  }, [accountId, courseId, quizId, reload])

  useEffect(() => {
    if (!deadline) return
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setSeconds(left)
      if (!left) clearInterval(timer)
    }, 500)
    return () => clearInterval(timer)
  }, [deadline])

  async function begin() {
    if (starting || started) return
    if (!quiz.time_limit_minutes) {
      setStarted(true)
      return
    }
    const version = requestVersion.current
    setStarting(true)
    setErrorKey('')
    try {
      const attempt = await startQuiz(courseId, quizId)
      if (!mounted.current || version !== requestVersion.current) return
      if (!attempt.attempt_id || !Number.isInteger(attempt.seconds_remaining)) throw new Error('Missing timer')
      const draft = restoreDraft(accountId, courseId, attempt)
      setIndex(draft?.index ?? 0)
      setAnswers(draft?.answers ?? {})
      setQuiz(attempt)
      setSeconds(attempt.seconds_remaining)
      setDeadline(Date.now() + attempt.seconds_remaining * 1000)
      setStarted(true)
    } catch (error) {
      if (mounted.current && version === requestVersion.current) {
        setErrorKey(error.response?.data?.message === 'Attempt limit reached.' ? 'validation:quizLimit' : 'validation:quizLoadFailed')
      }
    } finally {
      if (mounted.current && version === requestVersion.current) setStarting(false)
    }
  }

  function retry() {
    setLoading(true)
    setErrorKey('')
    setReload(reload + 1)
  }

  const questions = quiz?.questions || []
  const total = questions.length
  const answered = Object.keys(answers).length
  const question = questions[index]
  const limitReached = quiz?.max_attempts != null && quiz.max_attempts > 0 && attemptCount >= quiz.max_attempts
  const timedPreview = !started && quiz?.time_limit_minutes > 0
  const expired = started && seconds === 0
  useEffect(() => {
    if (!started || !quiz?.attempt_id) return
    if (expired) clearDraft(accountId, courseId, quiz)
    else if (deadline) saveDraft(accountId, courseId, quiz, index, answers, deadline)
  }, [started, expired, accountId, courseId, quiz, index, answers, deadline])

  let validQuestions = timedPreview ? quiz.questions_count > 0 : total > 0
  const ids = new Set()
  for (const item of questions) {
    if (!Number.isInteger(item.id) || ids.has(item.id)) validQuestions = false
    ids.add(item.id)
    if (item.question_type === 'mcq') {
      if (!Array.isArray(item.options) || item.options.length === 0 ||
          !item.options.every(option => typeof option === 'string' && option.length > 0)) validQuestions = false
    } else if (item.question_type !== 'true_false') validQuestions = false
  }

  function changeAnswer(value) {
    if (submissionLock.current || uncertain) return
    setAnswers({ ...answers, [question.id]: value })
  }

  async function checkSavedAttempt() {
    if (checkLock.current) return
    const version = requestVersion.current
    checkLock.current = true
    setChecking(true)
    try {
      const history = await getQuizAttempts(courseId, quizId)
      if (!mounted.current || version !== requestVersion.current) return
      for (const attempt of history.data) {
        if (attempt.attempt_number <= lastAttemptNumber || !Array.isArray(attempt.answers)) continue
        if (attempt.answers.length !== questions.length) continue
        let matches = true
        for (const answer of attempt.answers) {
          if (answers[answer.question_id] !== answer.value) matches = false
        }
        if (matches) {
          clearDraft(accountId, courseId, quiz)
          navigate(resultsPath, { replace: true })
          return
        }
      }
      setErrorKey('validation:quizSubmitUnknown')
    } catch {
      if (mounted.current && version === requestVersion.current) setErrorKey('validation:quizSubmitUnknown')
    } finally {
      if (version === requestVersion.current) {
        checkLock.current = false
        if (mounted.current) setChecking(false)
      }
    }
  }

  async function submitAnswers() {
    if (submissionLock.current || uncertain || expired || answered !== total || !validQuestions || limitReached) return
    const version = requestVersion.current
    submissionLock.current = true
    const values = questions.map(item => ({ question_id: item.id, value: answers[item.id] }))
    setSubmitting(true)
    setErrorKey('')
    try {
      await submitQuiz(courseId, quizId, values, quiz.attempt_id)
      if (!mounted.current || version !== requestVersion.current) return
      setConfirmOpen(false)
      clearDraft(accountId, courseId, quiz)
      navigate(resultsPath, { replace: true })
    } catch (error) {
      if (!mounted.current || version !== requestVersion.current) return
      const status = error.response?.status
      const rejected = status >= 400 && status < 500 && status !== 408 && status !== 499
      if (!rejected) {
        setConfirmOpen(false)
        setUncertain(true)
        setErrorKey('validation:quizSubmitUnknown')
        await checkSavedAttempt()
        return
      }
      if (status === 401 || status === 419) setErrorKey('validation:quizSignIn')
      else if (status === 403) setErrorKey('validation:quizAccess')
      else if (status === 404) setErrorKey('validation:quizNotFound')
      else if (status === 409) {
        if (error.response?.data?.message === 'Attempt limit reached.') {
          setErrorKey('validation:quizLimit')
          setAttemptCount(quiz.max_attempts)
        } else if (error.response?.data?.message === 'No active timed attempt.') {
          setDeadline(null)
          setSeconds(0)
        } else setErrorKey('validation:quizConflict')
      } else if (status === 422) setErrorKey('validation:quizInvalid')
      else setErrorKey('validation:quizSubmitFailed')
      setConfirmOpen(false)
    } finally {
      if (version === requestVersion.current) {
        submissionLock.current = false
        if (mounted.current) setSubmitting(false)
      }
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title={quiz?.title ? <bdi>{quiz.title}</bdi> : t('navigation:quizzes')} />
      {loading && <Loader />}
      {errorKey && <div className="space-y-3"><ErrorMessage>{t(errorKey)}</ErrorMessage>
        {!quiz && <Button variant="outline" onClick={retry}>{t('retry')}</Button>}
        {quiz && <Link className="font-semibold text-primary underline" to={resultsPath}>{t('quizHistory')}</Link>}
      </div>}
      {uncertain && <Button variant="outline" loading={checking} onClick={checkSavedAttempt}>{t('quizCheckResult')}</Button>}
      {!loading && quiz && !validQuestions && <ErrorMessage>{t('validation:quizUnavailable')}</ErrorMessage>}
      {!loading && quiz && validQuestions && !started && (
        <Card className="max-w-2xl space-y-4">
          <p>{t('quizQuestions', { count: timedPreview ? quiz.questions_count : total })}</p>
          {timedPreview && <p>{t('timedQuizNotice', { minutes: quiz.time_limit_minutes })}</p>}
          <p>{t('quizPreviousAttempts', { count: attemptCount })}</p>
          {quiz.max_attempts > 0 && <p>{t('quizMaxAttempts', { count: quiz.max_attempts })}</p>}
          {limitReached && <ErrorMessage>{t('validation:quizLimit')}</ErrorMessage>}
          <div className="flex flex-wrap gap-3">
            <Button loading={starting} disabled={limitReached} onClick={begin}>{t('quizStart')}</Button>
            <Link className="self-center font-semibold text-primary underline" to={resultsPath}>{t('quizHistory')}</Link>
          </div>
        </Card>
      )}
      {expired && !submitting && <Card className="space-y-3">
        <p role="status">{t('timedQuizClosed')}</p>
        <Link className="text-primary underline" to={resultsPath}>{t('quizHistory')}</Link>
      </Card>}
      {!loading && started && !expired && question && (
        <div className="max-w-3xl space-y-5">
          {seconds !== null && <p role="timer" className="font-semibold tabular-nums">
            {t('timeRemaining')} <bdi dir="ltr">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</bdi>
          </p>}
          <QuizProgress currentQuestion={index + 1} totalQuestions={total} answeredQuestions={answered} />
          <QuestionCard question={question} selectedAnswer={answers[question.id]} onAnswerChange={changeAnswer} disabled={submitting || uncertain} />
          <div className="flex flex-wrap justify-between gap-3">
            <Button variant="outline" disabled={index === 0 || submitting || uncertain} onClick={() => setIndex(index - 1)}>{t('previous')}</Button>
            {index < total - 1 ? (
              <Button disabled={submitting || uncertain} onClick={() => setIndex(index + 1)}>{t('next')}</Button>
            ) : (
              <Button disabled={answered !== total || submitting || uncertain || limitReached} onClick={() => setConfirmOpen(true)}>{t('quizSubmit')}</Button>
            )}
          </div>
          {index === total - 1 && answered !== total && <p role="status" className="text-sm text-muted">{t('quizRemaining', { count: total - answered })}</p>}
        </div>
      )}
      <ConfirmDialog open={confirmOpen && !expired} title={t('quizConfirm')} confirmLabel={t('quizSubmit')} busy={submitting}
        onClose={() => { if (!submitting) setConfirmOpen(false) }} onConfirm={submitAnswers}>
        <p>{t('quizConfirmText')}</p>
      </ConfirmDialog>
    </div>
  )
}
