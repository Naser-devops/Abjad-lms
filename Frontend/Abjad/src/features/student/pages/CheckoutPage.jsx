import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Button from '../../../components/common/Button'
import Card from '../../../components/common/Card'
import PageHeader from '../../../components/common/PageHeader'
import Loader from '../../../components/feedback/Loader'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import formatCurrency from '../../../utils/formatCurrency'
import api, { getCsrfCookie } from '../../../api/axios'
import { stripeLink } from '../utils/checkout'

export default function CheckoutPage() {
  const { attempt } = useParams()
  return <CheckoutStatus key={attempt} attempt={attempt} />
}

function CheckoutStatus({ attempt }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const path = '/api/student/checkout/' + encodeURIComponent(attempt)

  useEffect(() => {
    let active = true
    let timer
    async function check(remaining) {
      try {
        await getCsrfCookie()
        if (!active) return
        const { data } = await api.post(path + '/sync', {}, { timeout: 30000 })
        if (!active) return
        const checkout = data.data
        if (checkout.status === 'paid') {
          navigate('/student/subscription', { replace: true, state: { subscriptionActivated: true } })
          return
        }
        setResult(checkout)
        if (remaining && ['creating', 'processing'].includes(checkout.status)) {
          timer = setTimeout(() => check(remaining - 1), 3000)
        }
      } catch (err) {
        if (active) setError(err.response?.status === 404 ? 'checkoutMissing' : 'checkoutRetry')
      } finally {
        if (active) setBusy(false)
      }
    }
    check(4)
    return () => { active = false; clearTimeout(timer) }
  }, [path, reload, navigate])

  async function cancel() {
    setBusy(true)
    setError('')
    try {
      await getCsrfCookie()
      const { data } = await api.post(path + '/cancel', {}, { timeout: 30000 })
      if (data.data.status === 'paid') {
        navigate('/student/subscription', { replace: true, state: { subscriptionActivated: true } })
      } else setResult(data.data)
    } catch {
      setError('checkoutRetry')
    } finally {
      setBusy(false)
    }
  }

  const resume = stripeLink(result)
  const status = result?.status
  const retry = () => {
    setBusy(true)
    setError('')
    setReload(value => value + 1)
  }

  return <div className="space-y-6">
    <PageHeader title={t('checkoutTitle')} />
    <Card className="max-w-2xl space-y-4">
      {busy && <Loader />}
      {error && <ErrorMessage>{t(error)}</ErrorMessage>}
      {result && <>
        <h2 className="text-xl font-semibold text-heading"><bdi>{result.plan}</bdi> · <bdi>{formatCurrency(Number(result.amount), result.currency)}</bdi></h2>
        <p role="status">{t('checkoutStatus.' + status, t('checkoutRetry'))}</p>
      </>}
      <div className="flex flex-wrap items-center gap-3">
        {resume && !error && <Button disabled={busy} onClick={() => window.location.assign(resume)}>{t('checkoutResume')}</Button>}
        {status === 'open' && !error && <Button variant="outline" disabled={busy} onClick={cancel}>{t('checkoutCancel')}</Button>}
        {!busy && error !== 'checkoutMissing' && (error || ['processing', 'creating', 'open'].includes(status)) &&
          <Button variant="outline" onClick={retry}>{t('checkoutCheck')}</Button>}
        <Link className="font-semibold text-primary underline" to="/student/plans">{t('billingPlans')}</Link>
        <Link className="font-semibold text-primary underline" to="/student/payments">{t('navigation:payments')}</Link>
      </div>
    </Card>
  </div>
}
