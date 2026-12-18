import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Input from '../../../../components/forms/Input'
import Button from '../../../../components/common/Button'
import Card from '../../../../components/common/Card'
import ErrorMessage from '../../../../components/feedback/ErrorMessage'

import { signIn } from '../../../auth/authApi'
import { rememberSessionRole, signedIn } from '../../../auth/authSlice'

function AdminLoginPage() {
    const dispatch = useDispatch()
    const location = useLocation()
    const { t } = useTranslation('adminDashboard')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [errors, setErrors] = useState({})
    const [message, setMessage] = useState('')
    const [loading, setLoading] = useState(false)

    async function handleSubmit(event) {
        event.preventDefault()
        if (loading) return
        const nextErrors = {}
        if (!email.trim()) nextErrors.email = t('login.emailRequired')
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = t('login.emailInvalid')
        if (!password) nextErrors.password = t('login.passwordRequired')
        setErrors(nextErrors)
        setMessage('')
        if (Object.keys(nextErrors).length) return
        setLoading(true)
        try {
            const session = await signIn({ email: email.trim(), password, role: 'admin' })
            if (session.role !== 'admin' || !session.account) {
                setMessage('login.failed')
                return
            }
            rememberSessionRole('admin')
            dispatch(signedIn(session))
        } catch (error) {
            const messages = {
                401: 'auth:invalidCredentials',
                403: 'auth:invalidCredentials',
                419: 'auth:csrfRetry',
                422: 'auth:validationError',
                429: 'auth:rateLimit',
            }
            setMessage(messages[error.response?.status] || 'login.failed')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Card className="mx-auto w-full max-w-[420px] space-y-6">
            <h1 className="text-2xl font-semibold text-heading">{t('login.title')}</h1>
            {location.state?.expired && <p role="status">{t('auth:expiredDescription')}</p>}
            <form noValidate onSubmit={handleSubmit} className="space-y-4">
                <Input label={t('login.email')} name="email" type="email" autoComplete="email" required
                    value={email} disabled={loading} error={errors.email}
                    onChange={event => setEmail(event.target.value)} />
                <Input label={t('login.password')} name="password" type="password" autoComplete="current-password" required
                    value={password} disabled={loading} error={errors.password}
                    onChange={event => setPassword(event.target.value)} />
                {message && <ErrorMessage>{t(message)}</ErrorMessage>}
                <Button type="submit" fullWidth loading={loading}>{t('login.submit')}</Button>
            </form>
        </Card>
    )
}

export default AdminLoginPage
