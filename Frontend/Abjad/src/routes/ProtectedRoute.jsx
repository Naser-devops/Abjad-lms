import { useDispatch, useSelector } from 'react-redux'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Loader from '../components/feedback/Loader'
import GeneralError from '../features/public/components/GeneralError'
import { sessionCheckStarted } from '../features/auth/authSlice'

export default function ProtectedRoute({ role }) {
  const dispatch = useDispatch()
  const { t } = useTranslation('auth')
  const session = useSelector(state => state.auth)
  const { pathname } = useLocation()

  if (session.status === 'checking') return <Loader />
  if (session.status === 'checkError') {
    return <main className="wrap py-8"><GeneralError message={t('sessionCheckError')} onRetry={() => dispatch(sessionCheckStarted())} /></main>
  }
  if (role === 'admin' && ['guest', 'expired'].includes(session.status)) {
    return <Navigate to="/admin/login" replace state={{ expired: session.status === 'expired' }} />
  }
  if (session.status === 'expired') return <Navigate to="/session-expired" replace state={{ from: pathname, role }} />
  if (session.status === 'denied') return <Navigate to="/access-denied" replace />
  if (session.status !== 'authenticated') return <Navigate to="/login" replace state={{ from: pathname, role }} />
  if (session.role !== role) {
    return <Navigate to="/access-denied" replace />
  }
  return <Outlet />
}
