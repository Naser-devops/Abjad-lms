import { useTranslation } from 'react-i18next'
import Badge from '../../../components/common/Badge'
import Card from '../../../components/common/Card'
import formatCurrency from '../../../utils/formatCurrency'

export default function SubscriptionCard({ plan, current = false }) {
  const { t } = useTranslation()
  let price = '—'
  if (plan.price != null && /^[a-z]{3}$/i.test(plan.currency || '')) {
    price = formatCurrency(Number(plan.price), plan.currency.toUpperCase())
  } else if (plan.price != null) {
    price = String(plan.price) + (plan.currency ? ' ' + plan.currency : '')
  }

  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 dir="auto" className="text-xl font-semibold text-heading">{plan.name}</h2>
        {current && <Badge tone="success">{t('billingCurrentPlan')}</Badge>}
      </div>
      {plan.description && <p dir="auto" className="text-text">{plan.description}</p>}
      <p className="text-lg font-semibold text-heading"><bdi>{price}</bdi></p>
      {plan.billing_cycle && <p className="text-sm text-muted">{t('billingCycles.' + plan.billing_cycle, plan.billing_cycle)}</p>}
    </Card>
  )
}
