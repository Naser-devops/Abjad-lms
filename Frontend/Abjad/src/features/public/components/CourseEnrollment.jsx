import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Check, BookOpen } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Button from '../../../components/common/Button'
import Card from '../../../components/common/Card'
import Loader from '../../../components/feedback/Loader'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import { rememberSessionRole, sessionCheckStarted, signedOut } from '../../auth/authSlice'
import { enrollInCourse, getCourseEnrollment } from '../enrollmentApi'
import CoursePlans from './CoursePlans'

function StudentEnrollment({ courseId, coursePath }) {
  const { t } = useTranslation('public')
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [status, setStatus] = useState('checking')
  const [activeEnrollment, setActiveEnrollment] = useState(null)
  const [lookup, setLookup] = useState(0)
  const [errorKey, setErrorKey] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    getCourseEnrollment(courseId, controller.signal).then(enrollment => {
      if (controller.signal.aborted) return
      setActiveEnrollment(enrollment)
      setStatus(enrollment ? 'enrolled' : 'ready')
    }).catch(error => {
      if (controller.signal.aborted) return
      if (error.response?.status === 401) {
        rememberSessionRole(null)
        dispatch(signedOut('expired'))
        navigate('/session-expired', { replace: true, state: { role: 'student', from: coursePath } })
      } else if (error.response?.status === 403) {
        navigate('/access-denied', { replace: true })
      } else {
        setErrorKey('enrollment.lookupError')
        setStatus('checkError')
      }
    })

    return () => controller.abort()
  }, [courseId, coursePath, dispatch, navigate, lookup])

  async function handleEnroll() {
    if (status !== 'ready') return
    setStatus('submitting')
    setErrorKey('')
    try {
      setActiveEnrollment(await enrollInCourse(courseId))
      setStatus('enrolled')
    } catch (error) {
      const code = error.response?.status
      if (code === 409) {
        // An enrollment may have succeeded in another tab.
        setStatus('checking')
        setLookup(count => count + 1)
        return
      }
      if (code === 401) {
        rememberSessionRole(null)
        dispatch(signedOut('expired'))
        navigate('/session-expired', { replace: true, state: { role: 'student', from: coursePath } })
        return
      }
      if (code === 403 && error.response?.data?.message === 'Account is suspended.') {
        navigate('/access-denied', { replace: true })
        return
      }
      setErrorKey(code === 403 ? 'enrollment.ineligible' : code === 404 ? 'enrollment.unavailable' : code === 419 ? 'auth:csrfRetry' : 'enrollment.failed')
      setStatus(code === 404 ? 'unavailable' : 'ready')
    }
  }

  return (
    <div className="grid justify-items-start gap-2">
      {status === 'checking' && <Loader />}
      {status === 'enrolled' && (
        <>
          <p role="status" className="flex items-center gap-2 font-semibold text-success">
            <Check size={20} aria-hidden="true" />{t('enrollment.enrolled')}
          </p>
          <Link to={'/student/my-courses/' + activeEnrollment.id + '/play'}
            className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 font-semibold text-on-primary hover:underline">
            {t('enrollment.openCourse')}
          </Link>
        </>
      )}
      {errorKey && <ErrorMessage>{t(errorKey)}</ErrorMessage>}
      {status === 'checkError' && (
        <Button variant="outline" onClick={() => {
          setStatus('checking')
          setErrorKey('')
          setLookup(count => count + 1)
        }}>{t('retry')}</Button>
      )}
      {(status === 'ready' || status === 'submitting') && (
        <Button onClick={handleEnroll} loading={status === 'submitting'} startIcon={<BookOpen size={18} aria-hidden="true" />}>
          {t('enrollment.enroll')}
        </Button>
      )}
    </div>
  )
}

export default function CourseEnrollment({ courseId }) {
  const { t } = useTranslation('public')
  const { status, role, account } = useSelector(state => state.auth)
  const dispatch = useDispatch()
  const coursePath = '/courses/' + courseId

  return (
    <Card aria-labelledby="course-enrollment">
      <h2 id="course-enrollment" className="text-xl">{t('enrollment.title')}</h2>
      <p className="mb-4 mt-2 text-sm text-muted">{t('enrollment.requirements')}</p>
      {status === 'checking' && <Loader />}
      {status === 'checkError' && <Button variant="outline" onClick={() => dispatch(sessionCheckStarted())}>{t('retry')}</Button>}
      {status === 'authenticated' && role === 'student' && (
        <StudentEnrollment key={account.id} courseId={courseId} coursePath={coursePath} />
      )}
      {status === 'authenticated' && role !== 'student' && (
        <p className="text-muted">{t('enrollment.studentOnly')}</p>
      )}
      {['guest', 'expired', 'denied'].includes(status) && (
        <Link to="/login" state={{ role: 'student', from: coursePath }}
          className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 font-semibold text-on-primary hover:underline">
          {t('enrollment.signIn')}
        </Link>
      )}
      <CoursePlans />
    </Card>
  )
}
