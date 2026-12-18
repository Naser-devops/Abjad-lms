import { useEffect, useRef, useState } from 'react'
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
import { getQuiz, getQuizAttempts, submitQuiz } from '../api/quizzes'

export default function TakeQuizPage() {
  const { t } = useTranslation()
  const { courseId, quizId } = useParams()
  const navigate = useNavigate()
  const resultsPath = '/student/courses/' + courseId + '/quizzes/' + quizId + '/results'
  const [quiz, setQuiz] = useState(null)
  const [attemptCount, setAttemptCount] = useState(0)
  const [lastAttemptNumber, setLastAttemptNumber] = useState(0)
  const [loading, setLoading] = useState(true)
  const [started, setStarted] = useState(false)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [errorKey, setErrorKey] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [uncertain, setUncertain] = useState(false)
  const [checking, setChecking] = useState(false)
  const [reload, setReload] = useState(0)
  const routeKey = courseId + ':' + quizId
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
  }, [courseId, quizId])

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
  }, [courseId, quizId, reload])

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
  let validQuestions = total > 0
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
    if (submissionLock.current || uncertain || answered !== total || !validQuestions || limitReached) return
    const version = requestVersion.current
    submissionLock.current = true
    const values = questions.map(item => ({ question_id: item.id, value: answers[item.id] }))
    setSubmitting(true)
    setErrorKey('')
    try {
      await submitQuiz(courseId, quizId, values)
      if (!mounted.current || version !== requestVersion.current) return
      setConfirmOpen(false)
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
          <p>{t('quizQuestions', { count: total })}</p>
          <p>{t('quizPreviousAttempts', { count: attemptCount })}</p>
          {quiz.max_attempts > 0 && <p>{t('quizMaxAttempts', { count: quiz.max_attempts })}</p>}
          {limitReached && <ErrorMessage>{t('validation:quizLimit')}</ErrorMessage>}
          <div className="flex flex-wrap gap-3">
            <Button disabled={limitReached} onClick={() => setStarted(true)}>{t('quizStart')}</Button>
            <Link className="self-center font-semibold text-primary underline" to={resultsPath}>{t('quizHistory')}</Link>
          </div>
        </Card>
      )}
      {!loading && started && question && (
        <div className="max-w-3xl space-y-5">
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
      <ConfirmDialog open={confirmOpen} title={t('quizConfirm')} confirmLabel={t('quizSubmit')} busy={submitting}
        onClose={() => { if (!submitting) setConfirmOpen(false) }} onConfirm={submitAnswers}>
        <p>{t('quizConfirmText')}</p>
      </ConfirmDialog>
    </div>
  )
}
