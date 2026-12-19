import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useParams } from 'react-router-dom'
import api from '../../../api/axios'
import Button from '../../../components/common/Button'
import PageHeader from '../../../components/common/PageHeader'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import Loader from '../../../components/feedback/Loader'
import Pagination from '../../../components/tables/Pagination'
import QuizResult from '../components/QuizResult'
import { getEnrollment } from '../api/coursePlayer'
import { getQuiz, getQuizAttempts } from '../api/quizzes'

export default function QuizResultsPage() {
  const { t } = useTranslation()
  const { courseId, quizId } = useParams()
  const location = useLocation()
  const [quiz, setQuiz] = useState(null)
  const [history, setHistory] = useState(null)
  const [enrollmentId, setEnrollmentId] = useState(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [quizLoading, setQuizLoading] = useState(true)
  const [quizError, setQuizError] = useState('')
  const [errorKey, setErrorKey] = useState('')
  const [reload, setReload] = useState(0)
  const routeKey = courseId + ':' + quizId
  const [previousRoute, setPreviousRoute] = useState(routeKey)
  const quizPath = '/student/courses/' + courseId + '/quizzes/' + quizId

  if (previousRoute !== routeKey) {
    setPreviousRoute(routeKey)
    setQuiz(null)
    setHistory(null)
    setEnrollmentId(null)
    setPage(1)
    setLoading(true)
    setQuizLoading(true)
    setErrorKey('')
    setQuizError('')
  }

  useEffect(() => {
    let active = true
    async function loadQuiz() {
      try {
        const details = await getQuiz(courseId, quizId)
        if (active) setQuiz(details)
      } catch (error) {
        if (active) setQuizError(resultError(error))
      } finally {
        if (active) setQuizLoading(false)
      }
    }
    loadQuiz()
    return () => { active = false }
  }, [courseId, quizId, reload])

  useEffect(() => {
    let active = true
    async function loadResults() {
      try {
        const data = await getQuizAttempts(courseId, quizId, page)
        if (!active) return
        setHistory(data)
      } catch (error) {
        if (!active) return
        setErrorKey(resultError(error))
      } finally {
        if (active) setLoading(false)
      }
    }
    loadResults()
    return () => { active = false }
  }, [courseId, quizId, page, reload])

  useEffect(() => {
    let active = true
    async function findEnrollment() {
      try {
        if (location.state?.enrollmentId) {
          try {
            const enrollment = await getEnrollment(location.state.enrollmentId)
            if (!active) return
            if (String(enrollment.course_id) === courseId) {
              setEnrollmentId(enrollment.id)
              return
            }
          } catch {
            if (!active) return
          }
        }
        // The authenticated enrollment list is filtered to this course.
        const response = await api.get('/api/student/enrollments', { params: { course_id: courseId, per_page: 1 } })
        const enrollment = response.data.data.data[0]
        if (active && enrollment) setEnrollmentId(enrollment.id)
      } catch {
        // The quiz history remains available if the optional course link cannot be loaded.
      }
    }
    findEnrollment()
    return () => { active = false }
  }, [courseId, location.state?.enrollmentId])

  function changePage(newPage) {
    setLoading(true)
    setErrorKey('')
    setPage(newPage)
  }

  function retry() {
    setLoading(true)
    setQuizLoading(true)
    setQuizError('')
    setErrorKey('')
    setReload(reload + 1)
  }

  const attempts = history?.data || []
  // The first attempt is already shown in the latest-result summary.
  const previousAttempts = (page === 1 ? attempts.slice(1) : attempts)
    .filter(attempt => page !== 1 || attempt.id !== attempts[0]?.id)
    .filter((attempt, index, list) => list.findIndex(item => item.id === attempt.id) === index)
  const canRetake = quiz && history && (quiz.max_attempts == null || quiz.max_attempts <= 0 || history.total < quiz.max_attempts)

  return (
    <div className="space-y-6">
      <PageHeader title={t('quizResults')} description={quiz?.title && <bdi>{quiz.title}</bdi>} />
      {(loading || quizLoading) && <Loader />}
      {(errorKey || quizError) && <div className="space-y-3"><ErrorMessage>{t(errorKey || quizError)}</ErrorMessage><Button variant="outline" onClick={retry}>{t('retry')}</Button></div>}
      {!loading && !quizLoading && !errorKey && !quizError && attempts.length === 0 && <EmptyState title={t('quizNoAttempts')} />}
      {!loading && !quizLoading && !errorKey && !quizError && page === 1 && attempts.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-heading">{t('quizLatest')}</h2>
          <QuizResult attempt={attempts[0]} />
        </section>
      )}
      {!loading && !quizLoading && !errorKey && !quizError && (previousAttempts.length > 0 || history?.last_page > 1) && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-heading">{t('quizHistory')}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {previousAttempts.map(attempt => <QuizResult key={attempt.id} attempt={attempt} />)}
          </div>
          <Pagination meta={history} onPageChange={changePage} />
        </section>
      )}
      <div className="flex flex-wrap gap-3">
        <Link className="font-semibold text-primary underline" to={'/student/quizzes?courseId=' + courseId}>{t('quizBackList')}</Link>
        {enrollmentId && <Link className="font-semibold text-primary underline" to={'/student/my-courses/' + enrollmentId + '/play'}>{t('quizBackCourse')}</Link>}
        {!loading && !quizLoading && !errorKey && !quizError && canRetake && <Link className="font-semibold text-primary underline" to={quizPath}>{t('quizStart')}</Link>}
      </div>
    </div>
  )
}

function resultError(error) {
  const status = error.response?.status
  if (status === 401 || status === 419) return 'validation:quizSignIn'
  if (status === 403) return 'validation:quizAccess'
  if (status === 404) return 'validation:quizNotFound'
  if (!error.response) return 'validation:quizNetwork'
  return 'validation:quizLoadFailed'
}
