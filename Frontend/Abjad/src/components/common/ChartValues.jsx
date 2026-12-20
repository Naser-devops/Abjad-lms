import { useTranslation } from 'react-i18next'

export default function ChartValues({ points }) {
  const { t, i18n } = useTranslation()
  const formatter = new Intl.NumberFormat(i18n.resolvedLanguage)

  return <details className="mt-3 border-t border-border pt-1">
    <summary className="min-h-11 rounded-sm py-2 text-sm font-semibold text-primary">{t('chartValues')}</summary>
    <dl className="divide-y divide-border">
      {points.map(({ label, total }, index) => <div key={`${label}-${index}`} className="flex items-baseline justify-between gap-4 py-2 text-sm">
        <dt dir="auto">{label}</dt>
        <dd className="font-semibold tabular-nums text-heading">{formatter.format(total)}</dd>
      </div>)}
    </dl>
  </details>
}
