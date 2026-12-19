import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../../../components/common/Button'
import PageHeader from '../../../components/common/PageHeader'
import Select from '../../../components/forms/Select'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import Loader from '../../../components/feedback/Loader'
import Pagination from '../../../components/tables/Pagination'
import ConfirmDialog from '../../../components/feedback/ConfirmDialog'
import { planAction, stripeLink } from '../utils/checkout'
import formatCurrency from '../../../utils/formatCurrency'
import SubscriptionCard from '../components/SubscriptionCard'
import api, { getCsrfCookie } from '../../../api/axios'
import { getCurrentSubscription, getPlans, getSubscriptions } from '../api/subscriptions'

export default function SubscriptionPlansPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [cycle, setCycle] = useState('')
  const [page, setPage] = useState(1)
  const [plans, setPlans] = useState(null)
  const [current, setCurrent] = useState(null)
  const [pending, setPending] = useState(null)
  const [checkout, setCheckout] = useState(null)
  const [selectedPlan, setSelectedPlan] = useState(null)
  const [ready, setReady] = useState(false)
  const [sending, setSending] = useState(false)
  const [requestError, setRequestError] = useState('')
  const [currentError, setCurrentError] = useState(false)
  const [errorKey, setErrorKey] = useState('')
  const [reload, setReload] = useState(0)

  const mode = plans?.billingMode
  const actionLabel = plan => t({
    stripe: 'checkoutPay', free: 'checkoutFree', demo: 'requestPlan', unavailable: 'billingPurchaseUnavailable',
  }[planAction(plan, mode)])

  useEffect(() => {
    let active = true
    async function loadPlans() {
      try {
        const data = await getPlans(page, cycle)
        if (active) setPlans(data)
      } catch (error) {
        if (!active) return
        const status = error.response?.status
        if (status === 401 || status === 419) setErrorKey('validation:billingSignIn')
        else if (status === 403) setErrorKey('validation:billingAccess')
        else if (status === 404) setErrorKey('validation:billingNotFound')
        else if (status === 422) setErrorKey('validation:billingFilters')
        else if (status === 503) setErrorKey('validation:billingUnavailable')
        else if (!error.response) setErrorKey('validation:billingNetwork')
        else setErrorKey('validation:billingLoadFailed')
      }
    }
    loadPlans()
    return () => { active = false }
  }, [page, cycle, reload])

  useEffect(() => {
    let active = true
    async function loadCurrent() {
      try {
        const [subscription, requests, attempt] = await Promise.all([
          getCurrentSubscription(), getSubscriptions('pending'), api.get('/api/student/checkout'),
        ])
        if (active) {
          setCheckout(attempt.data.data)
          setCurrent(subscription)
          setPending(requests.data[0] ?? null)
          setReady(true)
        }
      } catch {
        if (active) setCurrentError(true)
      }
    }
    loadCurrent()
    return () => { active = false }
  }, [reload])

  function changeCycle(event) {
    setPlans(null)
    setErrorKey('')
    setPage(1)
    setCycle(event.target.value)
  }

  function changePage(newPage) {
    setPlans(null)
    setErrorKey('')
    setPage(newPage)
  }

  async function requestPlan(plan) {
    const action = planAction(plan, mode)
    if (!ready || current || pending || checkout || sending || action === 'unavailable') return
    setSending(true)
    setRequestError('')
    try {
      await getCsrfCookie()
      if (action === 'stripe') {
        const { data } = await api.post('/api/student/checkout', { plan_id: plan.id }, { timeout: 30000 })
        const url = stripeLink(data.data)
        if (url) window.location.assign(url)
        else navigate('/student/checkout/' + data.data.id)
        return
      }
      const response = await api.post('/api/student/subscriptions', { plan_id: plan.id })
      if (response.data.data?.status !== 'active') throw new Error('Unexpected subscription status')
      navigate('/student/subscription', { state: { subscriptionActivated: true } })
    } catch (error) {
      const status = error.response?.status
      setRequestError(status === 402 ? 'billingPaymentRequired'
        : action === 'stripe' ? 'checkoutRetry'
          : status === 409 ? 'billingSubscriptionExists' : 'planRequestError')
    } finally {
      setSending(false)
      setSelectedPlan(null)
    }
  }

  function retry() {
    setReady(false)
    setRequestError('')
    setPlans(null)
    setErrorKey('')
    setCurrentError(false)
    setCurrent(null)
    setReload(reload + 1)
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t('billingPlans')} />
      {plans && <p className="text-muted">{t(mode === 'stripe_sandbox' ? 'checkoutNotice'
        : mode === 'demo' ? 'billingActivationNotice' : 'checkoutDisabled')}</p>}
      {checkout && <Link className="inline-block font-semibold text-primary underline"
        to={'/student/checkout/' + checkout.id}>{t('checkoutPending', { plan: checkout.plan })}</Link>}
      {pending && <p role="status">{t('billingLegacyPending')}</p>}
      {(pending || requestError) && <Button variant="outline" onClick={retry}>{t('retry')}</Button>}
      {requestError && <ErrorMessage>{t(requestError)}</ErrorMessage>}
      <Select label={t('billingCycle')} value={cycle} onChange={changeCycle}>
        <option value="">{t('billingAllCycles')}</option>
        <option value="monthly">{t('billingCycles.monthly')}</option>
        <option value="yearly">{t('billingCycles.yearly')}</option>
      </Select>
      {currentError && <div className="space-y-2"><ErrorMessage>{t('validation:billingCurrentFailed')}</ErrorMessage><Button variant="outline" onClick={retry}>{t('retry')}</Button></div>}
      {!plans && !errorKey && <Loader />}
      {errorKey && <div className="space-y-3"><ErrorMessage>{t(errorKey)}</ErrorMessage><Button variant="outline" onClick={retry}>{t('retry')}</Button></div>}
      {plans && plans.data.length === 0 && <EmptyState title={t('billingNoPlans')} />}
      {plans && <div className="grid gap-4 md:grid-cols-2 wide:grid-cols-3">
        {plans.data.filter(plan => plan.is_active === true).map(plan => (
          <div key={plan.id} className="space-y-3">
            <SubscriptionCard plan={plan} current={current?.plan_id === plan.id} />
            {ready && !current && !pending && !checkout && (
              <Button disabled={sending || planAction(plan, mode) === 'unavailable'}
                onClick={() => setSelectedPlan(plan)}>{actionLabel(plan)}</Button>
            )}
          </div>
        ))}
      </div>}
      {plans && <Pagination meta={plans} onPageChange={changePage} />}
      <Link className="font-semibold text-primary underline" to="/student/subscription">{t('billingMySubscription')}</Link>
      <ConfirmDialog open={Boolean(selectedPlan)} title={actionLabel(selectedPlan)} busy={sending}
        onClose={() => !sending && setSelectedPlan(null)} onConfirm={() => requestPlan(selectedPlan)}
        confirmLabel={actionLabel(selectedPlan)} confirmVariant="primary">
        <p>{planAction(selectedPlan, mode) === 'stripe'
          ? t('checkoutConfirm', { plan: selectedPlan.name, price: formatCurrency(Number(selectedPlan.price), 'USD') })
          : t('billingActivationConfirm', { plan: selectedPlan?.name })}</p>
      </ConfirmDialog>
    </div>
  )
}
