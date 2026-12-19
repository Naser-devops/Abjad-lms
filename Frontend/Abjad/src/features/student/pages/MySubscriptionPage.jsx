import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import Badge from '../../../components/common/Badge'
import Button from '../../../components/common/Button'
import Card from '../../../components/common/Card'
import PageHeader from '../../../components/common/PageHeader'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import Loader from '../../../components/feedback/Loader'
import Pagination from '../../../components/tables/Pagination'
import formatCurrency from '../../../utils/formatCurrency'
import formatDate from '../../../utils/formatDate'
import { getSubscriptions } from '../api/subscriptions'

export default function MySubscriptionPage() {
  const { t } = useTranslation()
  const location = useLocation()
  const [subscriptions, setSubscriptions] = useState(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [errorKey, setErrorKey] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let active = true
    async function loadSubscription() {
      try {
        // Show every status here. Access is still checked separately by the server.
        const data = await getSubscriptions(undefined, page)
        if (active) setSubscriptions(data)
      } catch (error) {
        if (!active) return
        const status = error.response?.status
        if (status === 401 || status === 419) setErrorKey('validation:billingSignIn')
        else if (status === 403) setErrorKey('validation:billingAccess')
        else if (status === 404) setErrorKey('validation:billingNotFound')
        else if (status === 503) setErrorKey('validation:billingUnavailable')
        else if (!error.response) setErrorKey('validation:billingNetwork')
        else setErrorKey('validation:billingLoadFailed')
      } finally {
        if (active) setLoading(false)
      }
    }
    loadSubscription()
    return () => { active = false }
  }, [reload, page])

  function retry() {
    setLoading(true)
    setErrorKey('')
    setReload(reload + 1)
  }

  function changePage(next) {
    setLoading(true)
    setErrorKey('')
    setPage(next)
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t('navigation:subscriptions')} />
      {location.state?.subscriptionActivated && <p role="status" className="text-success">{t('billingActivationSuccess')}</p>}
      {loading && <Loader />}
      {errorKey && <div className="space-y-3"><ErrorMessage>{t(errorKey)}</ErrorMessage><Button variant="outline" onClick={retry}>{t('retry')}</Button></div>}
      {!loading && !errorKey && subscriptions?.data.length === 0 && <EmptyState title={t('billingNoCurrent')} description={t('billingExploreHint')}
        action={<Link className="font-semibold text-primary underline" to="/student/plans">{t('billingPlans')}</Link>} />}
      {!loading && !errorKey && subscriptions?.data.length > 0 && (
        <>
          {subscriptions.data.map(subscription => {
            const plan = subscription.subscription_plan
            let price = '—'
            if (plan?.price != null && /^[a-z]{3}$/i.test(plan.currency || '')) {
              price = formatCurrency(Number(plan.price), plan.currency.toUpperCase())
            } else if (plan?.price != null) {
              price = String(plan.price) + (plan.currency ? ' ' + plan.currency : '')
            }
            return <Card key={subscription.id} title={plan?.name || t('billingPlan')} className="max-w-3xl space-y-4">
              <Badge tone={subscription.status === 'active' ? 'success' : 'info'}>{t('billingStatuses.' + subscription.status, subscription.status)}</Badge>
              <dl className="grid gap-4 sm:grid-cols-2">
                <div><dt className="text-sm text-muted">{t('billingStarts')}</dt><dd>{subscription.starts_at ? formatDate(subscription.starts_at) : '—'}</dd></div>
                <div><dt className="text-sm text-muted">{t('billingEnds')}</dt><dd>{subscription.ends_at ? formatDate(subscription.ends_at) : '—'}</dd></div>
                <div><dt className="text-sm text-muted">{t('billingCycle')}</dt><dd>{plan?.billing_cycle ? t('billingCycles.' + plan.billing_cycle, plan.billing_cycle) : '—'}</dd></div>
                <div><dt className="text-sm text-muted">{t('billingPrice')}</dt><dd><bdi>{price}</bdi></dd></div>
              </dl>
            </Card>
          })}
          <Pagination meta={subscriptions} onPageChange={changePage} />
          <div className="flex flex-wrap gap-3">
            <Link className="font-semibold text-primary underline" to="/student/plans">{t('billingPlans')}</Link>
            <Link className="font-semibold text-primary underline" to="/student/payments">{t('navigation:payments')}</Link>
          </div>
        </>
      )}
    </div>
  )
}
