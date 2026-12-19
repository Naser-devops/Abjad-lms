import { useDispatch, useSelector } from 'react-redux'
import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Loader from '../components/feedback/Loader'
import GeneralError from '../features/public/components/GeneralError'
import { sessionCheckStarted } from '../features/auth/authSlice'
import { courseReturnPath } from '../features/auth/courseReturnPath'

export default function GuestRoute() {
  const { t } = useTranslation('auth')
  const dispatch = useDispatch()
  const { status, role } = useSelector(state => state.auth)
  const location = useLocation()
  const [query] = useSearchParams()

  if (status === 'checking') return <Loader />
  if (status === 'checkError') {
    return <GeneralError message={t('sessionCheckError')} onRetry={() => dispatch(sessionCheckStarted())} />
  }
  if (status === 'authenticated') {
    if (role === 'admin') return <Navigate to="/admin/dashboard" replace />
    if (role === 'instructor') return <Navigate to="/instructor" replace />
    if (role === 'student') {
      const from = query.get('google') === 'signed-in' ? query.get('course') : location.state?.from
      return <Navigate to="/student/placement" replace state={{ course: courseReturnPath(from) }} />
    }
    return <Navigate to="/" replace />
  }
  return <Outlet />
}
