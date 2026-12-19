import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Button from '../../../components/common/Button'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import { signOut } from '../authApi'
import { rememberSessionRole, signedOut } from '../authSlice'

export default function AuthActions({ studentPath }) {
  const { t } = useTranslation('auth')
  const { status, account, role } = useSelector(state => state.auth)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function handleSignOut() {
    setBusy(true)
    setFailed(false)
    let next = '/'
    try {
      await signOut(role)
    } catch (error) {
      if (error.response?.status !== 401) {
        setFailed(true)
        setBusy(false)
        return
      }
      next = '/session-expired'
    }
    rememberSessionRole(null)
    dispatch(signedOut(next === '/session-expired' && role === 'student' ? 'expired' : undefined))
    setBusy(false)
    navigate(next, { replace: true, state: next === '/session-expired' ? { role } : undefined })
  }

  if (status === 'checking') return null
  const linkStyle = 'inline-flex min-h-11 items-center px-2 text-sm font-semibold text-primary hover:underline'

  if (status !== 'authenticated') {
    return (
      <div className="flex flex-wrap gap-1">
        <Link className={linkStyle} to="/login">{t('login')}</Link>
        <Link className={linkStyle} to="/register">{t('register')}</Link>
      </div>
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="max-w-36 truncate text-sm text-muted" dir="auto">{account.name}</span>
      {role === 'student' && studentPath && <Link className={linkStyle} to={studentPath}>{t('navigation:placement')}</Link>}
      {role === 'admin' && <Link className={linkStyle} to="/admin/dashboard">{t('navigation:dashboard')}</Link>}
      {role === 'instructor' && <Link className={linkStyle} to="/instructor">{t('navigation:dashboard')}</Link>}
      <Button size="sm" variant="outline" onClick={handleSignOut} loading={busy}>{t('logout')}</Button>
      {failed && <ErrorMessage>{t('logoutError')}</ErrorMessage>}
    </div>
  )
}
