import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Button from '../../../components/common/Button'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import Input from '../../../components/forms/Input'
import Select from '../../../components/forms/Select'
import { registerAccount, signIn } from '../authApi'
import { rememberSessionRole, signedIn } from '../authSlice'

export default function AccountPage({ registration = false }) {
  const { t } = useTranslation('auth')
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const [query] = useSearchParams()
  const preferredRole = query.get('role') || location.state?.role
  const roles = registration ? ['student', 'instructor'] : ['student', 'instructor', 'admin']
  const [role, setRole] = useState(roles.includes(preferredRole) ? preferredRole : 'student')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const displayError = field => fieldErrors[field] ? t('fields.' + field + 'Error') : undefined
  const hasReturn = location.state?.from === '/student/placement'

  async function handleSubmit(event) {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    const email = form.get('email').trim()
    const password = form.get('password')
    const name = registration ? form.get('name').trim() : ''
    const confirmation = registration ? form.get('password_confirmation') : ''
    setMessage('')
    setFieldErrors({})

    if (registration && !name) {
      setFieldErrors({ name: true })
      return
    }
    if (registration && password !== confirmation) {
      setFieldErrors({ password_confirmation: true })
      return
    }

    setBusy(true)
    try {
      if (registration) {
        await registerAccount(role, { name, email, password, password_confirmation: confirmation })
        navigate('/login', {
          replace: true,
          state: { registered: true, email, role, from: hasReturn ? '/student/placement' : undefined },
        })
      } else {
        const session = await signIn({ email, password, role })
        rememberSessionRole(session.role)
        dispatch(signedIn(session))
      }
    } catch (error) {
      const status = error.response?.status
      if (status === 403) {
        navigate('/access-denied', { replace: true })
      } else if (status === 422) {
        setFieldErrors(error.response.data.errors || {})
        setMessage('validationError')
      } else if (status === 401) {
        setMessage('invalidCredentials')
      } else if (status === 419) {
        setMessage('csrfRetry')
      } else if (status === 429) {
        setMessage('rateLimit')
      } else {
        setMessage('requestError')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="grid gap-5" aria-labelledby="account-title">
      <header>
        <h1 className="text-3xl" id="account-title">{t(registration ? 'register' : 'login')}</h1>
        <p className="mt-2 text-muted">{t(registration ? 'registerIntro' : 'loginIntro')}</p>
      </header>
      {!registration && location.state?.registered && <p role="status" className="text-success">{t('registered')}</p>}
      {message && <ErrorMessage>{t(message)}</ErrorMessage>}
      <form className="grid gap-4" onSubmit={handleSubmit}>
        <Select label={t('role')} value={role} onChange={event => setRole(event.target.value)} disabled={busy}
          options={roles.map(option => ({ value: option, label: t('roles.' + option) }))} />
        {registration && <Input name="name" label={t('fields.name')} autoComplete="name"
          maxLength={100} required disabled={busy} error={displayError('name')} />}
        <Input name="email" type="email" label={t('fields.email')} autoComplete="email" dir="ltr"
          defaultValue={location.state?.email || ''} maxLength={255} required disabled={busy} error={displayError('email')} />
        <Input name="password" type="password" label={t('fields.password')}
          autoComplete={registration ? 'new-password' : 'current-password'} minLength={registration ? 8 : undefined}
          hint={registration ? t('passwordHint') : undefined} required disabled={busy} error={displayError('password')} />
        {registration && <Input name="password_confirmation" type="password" label={t('fields.password_confirmation')}
          autoComplete="new-password" required disabled={busy} error={displayError('password_confirmation')} />}
        <Button type="submit" loading={busy} fullWidth>{t(registration ? 'register' : 'login')}</Button>
      </form>
      <div className="flex flex-wrap gap-x-3 gap-y-2 text-sm">
        <Link to={registration ? '/login' : '/register'} state={{ role, from: hasReturn ? '/student/placement' : undefined }}
          className="font-semibold text-primary hover:underline">
          {t(registration ? 'existingAccount' : 'needAccount')}
        </Link>
        <Link to="/" className="text-muted hover:underline">{t('public:notFound.home')}</Link>
      </div>
    </section>
  )
}
