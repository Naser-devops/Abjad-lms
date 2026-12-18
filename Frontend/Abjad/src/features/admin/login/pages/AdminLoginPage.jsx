import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Input from '../../../../components/forms/Input'
import Button from '../../../../components/common/Button'
import Card from '../../../../components/common/Card'
import ErrorMessage from '../../../../components/feedback/ErrorMessage'

// The caller can supply an asynchronous submit handler when integration is available.
function AdminLoginPage({ onSubmit }) {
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
        if (!onSubmit) {
            setMessage(t('login.unavailable'))
            return
        }
        setLoading(true)
        try {
            await onSubmit({ email: email.trim(), password })
        } catch (error) {
            setMessage(error?.response?.data?.message || t('login.failed'))
        } finally {
            setLoading(false)
        }
    }

    return (
        <Card className="mx-auto w-full max-w-[420px] space-y-6">
            <h1 className="text-2xl font-semibold text-heading">{t('login.title')}</h1>
            <form noValidate onSubmit={handleSubmit} className="space-y-4">
                <Input label={t('login.email')} type="email" autoComplete="email" required
                    value={email} disabled={loading} error={errors.email}
                    onChange={event => setEmail(event.target.value)} />
                <Input label={t('login.password')} type="password" autoComplete="current-password" required
                    value={password} disabled={loading} error={errors.password}
                    onChange={event => setPassword(event.target.value)} />
                {message && <ErrorMessage>{message}</ErrorMessage>}
                <Button type="submit" fullWidth loading={loading}>{t('login.submit')}</Button>
            </form>
        </Card>
    )
}

export default AdminLoginPage
