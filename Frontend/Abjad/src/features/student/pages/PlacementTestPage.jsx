import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router-dom'
import { courseReturnPath } from '../../auth/courseReturnPath'
import Button from '../../../components/common/Button'
import Card from '../../../components/common/Card'
import PageHeader from '../../../components/common/PageHeader'
import ConfirmDialog from '../../../components/feedback/ConfirmDialog'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import Loader from '../../../components/feedback/Loader'
import QuestionCard from '../components/QuestionCard'
import QuizProgress from '../components/QuizProgress'
import { getPlacementResult, getPlacementTest, submitPlacementTest } from '../api/placement'

export default function PlacementTestPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { state } = useLocation()
  const course = courseReturnPath(state?.course)
  const [stage, setStage] = useState('checking')
  const [test, setTest] = useState(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [errorKey, setErrorKey] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [checkAgain, setCheckAgain] = useState(0)

  useEffect(() => {
    let active = true

    async function checkPreviousAttempt() {
      try {
        const result = await getPlacementResult()
        if (!active) return

        if (result.attempt) {
          navigate('/student/placement-test/result', { replace: true, state: { course } })
        } else {
          setStage('intro')
        }
      } catch (error) {
        if (!active) return
        const status = error.response?.status
        if (status === 401 || status === 419) {
          setErrorKey('validation:placementSignIn')
        } else if (status === 403) {
          setErrorKey('validation:placementAccess')
        } else if (!error.response) {
          setErrorKey('validation:placementNetwork')
        } else {
          setErrorKey('validation:placementCheckFailed')
        }
        setStage('checkError')
      }
    }

    checkPreviousAttempt()
    return () => { active = false }
  }, [navigate, checkAgain, course])

  async function startTest(variant = 'standard') {
    setErrorKey('')
    setStage('loadingTest')

    try {
      // Check again in case another tab submitted after this page opened.
      const result = await getPlacementResult()
      if (result.attempt) {
        navigate('/student/placement-test/result', { replace: true, state: { course } })
        return
      }

      const placementTest = await getPlacementTest(variant)
      const questions = placementTest?.questions
      let valid = Array.isArray(questions) && (variant === 'standard' ? questions.length === 15 : questions.length > 0 && questions.every(question => !question.audio_url))
      const ids = new Set()

      if (valid) {
        for (const question of questions) {
          if (!Number.isInteger(question.id) || ids.has(question.id)) valid = false
          ids.add(question.id)
          if (question.question_type === 'mcq') {
            if (!Array.isArray(question.options) || question.options.length === 0 ||
                !question.options.every(option => typeof option === 'string' && option.length > 0)) valid = false
          } else if (question.question_type !== 'true_false') {
            valid = false
          }
        }
      }

      if (!valid) {
        setErrorKey('validation:placementUnavailable')
        setStage('intro')
        return
      }

      setTest(placementTest)
      setCurrentIndex(0)
      setAnswers({})
      setStage('questions')
    } catch (error) {
      const status = error.response?.status
      if (status === 401 || status === 419) {
        setErrorKey('validation:placementSignIn')
      } else if (status === 403) {
        setErrorKey('validation:placementAccess')
      } else if (status === 503) {
        setErrorKey('validation:placementUnavailable')
      } else if (!error.response) {
        setErrorKey('validation:placementNetwork')
      } else {
        setErrorKey('validation:placementLoadFailed')
      }
      setStage('intro')
    }
  }

  function changeAnswer(value) {
    const question = test.questions[currentIndex]
    setAnswers({ ...answers, [question.id]: value })
  }

  async function submitAnswers() {
    if (submitting || !test || Object.keys(answers).length !== test.questions.length) return

    const submittedAnswers = test.questions.map(function (question) {
      return { question_id: question.id, value: answers[question.id] }
    })

    setSubmitting(true)
    setErrorKey('')
    try {
      await submitPlacementTest(submittedAnswers, test.variant)
      setConfirmOpen(false)
      navigate('/student/placement-test/result', { replace: true, state: { course } })
    } catch (error) {
      const status = error.response?.status
      if (status === 409) {
        // A 409 can mean another tab submitted, or that a level is missing.
        try {
          const result = await getPlacementResult()
          if (result.attempt) {
            setConfirmOpen(false)
            navigate('/student/placement-test/result', { replace: true, state: { course } })
            return
          }
          if (error.response?.data?.message?.includes('level must be created')) {
            setErrorKey('validation:placementLevelMissing')
          } else {
            setErrorKey('validation:placementConflict')
          }
        } catch {
          setErrorKey('validation:placementCheckFailed')
        }
      } else if (status === 401 || status === 419) {
        setErrorKey('validation:placementSignIn')
      } else if (status === 403) {
        setErrorKey('validation:placementAccess')
      } else if (status === 422) {
        setErrorKey('validation:placementInvalidAnswers')
      } else if (status === 503) {
        setErrorKey('validation:placementUnavailable')
      } else if (!error.response) {
        setErrorKey('validation:placementNetwork')
      } else {
        setErrorKey('validation:placementSubmitFailed')
      }
      setConfirmOpen(false)
    } finally {
      setSubmitting(false)
    }
  }

  const answeredCount = Object.keys(answers).length
  const question = test?.questions[currentIndex]

  return (
    <div className="space-y-6">
      <PageHeader title={t('placementTitle')} description={t('placementPurpose')} />

      {stage === 'checking' && <Loader label={t('placementChecking')} />}
      {stage === 'loadingTest' && <Loader label={t('placementLoadingQuestions')} />}

      {stage === 'checkError' && (
        <div className="space-y-3">
          <ErrorMessage>{t(errorKey)}</ErrorMessage>
          <Button variant="outline" onClick={() => {
            setStage('checking')
            setCheckAgain(checkAgain + 1)
          }}>{t('retry')}</Button>
        </div>
      )}

      {stage === 'intro' && (
        <Card className="max-w-2xl space-y-5">
          <p className="text-text">{t('placementIntro')}</p>
          <ul className="list-inside list-disc space-y-2 text-text">
            <li>{t('placementQuestionCount')}</li>
            <li>{t('placementAttemptLimit')}</li>
            <li>{t('placementLevelExplanation')}</li>
          </ul>
          {errorKey && <ErrorMessage>{t(errorKey)}</ErrorMessage>}
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => startTest()}>{t('placementStart')}</Button>
            <Button variant="outline" onClick={() => startTest('without_audio')}>{t('common:ux.placementWithoutAudio')}</Button>
          </div>
          <p className="text-sm text-muted">{t('common:ux.placementWithoutAudioHint')}</p>
        </Card>
      )}

      {stage === 'questions' && question && (
        <div className="max-w-3xl space-y-5">
          <QuizProgress currentQuestion={currentIndex + 1} totalQuestions={test.questions.length} answeredQuestions={answeredCount}
            label={t('placementProgress')} />
          <QuestionCard question={question} selectedAnswer={answers[question.id]} onAnswerChange={changeAnswer} />
          {errorKey && <ErrorMessage>{t(errorKey)}</ErrorMessage>}
          <div className="flex flex-wrap justify-between gap-3">
            <Button variant="outline" disabled={currentIndex === 0 || submitting} onClick={() => setCurrentIndex(currentIndex - 1)}>{t('previous')}</Button>
            {currentIndex < test.questions.length - 1 ? (
              <Button disabled={submitting} onClick={() => setCurrentIndex(currentIndex + 1)}>{t('next')}</Button>
            ) : (
              <Button disabled={answeredCount !== test.questions.length || submitting} onClick={() => setConfirmOpen(true)}>{t('placementSubmit')}</Button>
            )}
          </div>
          {currentIndex === test.questions.length - 1 && answeredCount !== test.questions.length && (
            <p className="text-sm text-muted" role="status">{t('placementCompleteAll', { remaining: test.questions.length - answeredCount })}</p>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title={t('placementConfirmTitle')}
        confirmLabel={t('placementSubmit')}
        busy={submitting}
        onClose={() => { if (!submitting) setConfirmOpen(false) }}
        onConfirm={submitAnswers}
      >
        <p>{t('placementConfirmText')}</p>
      </ConfirmDialog>
    </div>
  )
}
