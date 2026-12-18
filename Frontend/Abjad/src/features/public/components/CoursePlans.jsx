import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import Button from '../../../components/common/Button'
import Loader from '../../../components/feedback/Loader'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import Pagination from '../../../components/tables/Pagination'
import formatCurrency from '../../../utils/formatCurrency'
import { getPublicPlans } from '../publicApi'

export default function CoursePlans() {
  const { t, i18n } = useTranslation('public')
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState(1)
  const [result, setResult] = useState(null)
  const [status, setStatus] = useState('loading')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    getPublicPlans(page, controller.signal).then(data => {
      if (!controller.signal.aborted) {
        setResult(data)
        setStatus('success')
      }
    }).catch(() => {
      if (!controller.signal.aborted) setStatus('error')
    })
    return () => controller.abort()
  }, [open, page, retry])

  return (
    <details className="mt-5 border-t border-border pt-4" onToggle={event => {
      const expanded = event.currentTarget.open
      if (expanded) setStatus('loading')
      setOpen(expanded)
    }}>
      <summary className="min-h-11 cursor-pointer font-semibold text-primary">{t('enrollment.plans')}</summary>
      {open && status === 'loading' && <Loader />}
      {open && status === 'error' && (
        <div className="grid justify-items-start gap-2">
          <ErrorMessage>{t('enrollment.plansError')}</ErrorMessage>
          <Button variant="outline" onClick={() => {
            setStatus('loading')
            setRetry(count => count + 1)
          }}>{t('retry')}</Button>
        </div>
      )}
      {open && status === 'success' && (
        result.data.length === 0 ? <p className="text-sm text-muted">{t('enrollment.noPlans')}</p> : (
          <>
            <ul className="divide-y divide-border">
              {result.data.map(plan => (
                <li className="flex flex-wrap justify-between gap-2 py-3" key={plan.id}>
                  <span dir="auto">{plan.name}</span>
                  <span className="text-muted">
                    <bdi>{formatCurrency(plan.price, plan.currency, i18n.language)}</bdi>
                    {' · '}{t('enrollment.' + plan.billing_cycle)}
                  </span>
                </li>
              ))}
            </ul>
            <Pagination meta={result} onPageChange={number => {
              setStatus('loading')
              setPage(number)
            }} />
          </>
        )
      )}
    </details>
  )
}
