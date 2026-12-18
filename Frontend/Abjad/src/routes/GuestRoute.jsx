import { useDispatch, useSelector } from 'react-redux'
import { Navigate, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Loader from '../components/feedback/Loader'
import GeneralError from '../features/public/components/GeneralError'
import { sessionCheckStarted } from '../features/auth/authSlice'

export default function GuestRoute() {
  const { t } = useTranslation('auth')
  const dispatch = useDispatch()
  const { status, role } = useSelector(state => state.auth)

  if (status === 'checking') return <Loader />
  if (status === 'checkError') {
    return <GeneralError message={t('sessionCheckError')} onRetry={() => dispatch(sessionCheckStarted())} />
  }
  if (status === 'authenticated') {
    if (role === 'instructor') return <Navigate to="/instructor" replace />
    if (role === 'student') return <Navigate to="/student/placement" replace />
    return <Navigate to="/" replace />
  }
  return <Outlet />
}
