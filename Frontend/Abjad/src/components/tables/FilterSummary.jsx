import { useTranslation } from 'react-i18next'
import Button from '../common/Button'
import EmptyState from '../feedback/EmptyState'

export default function FilterSummary({ total, active, onClear, empty }) {
  const { t } = useTranslation()
  const reset = active && <Button variant="outline" onClick={onClear}>{t('ux.clearFilters')}</Button>
  if (empty) return <EmptyState title={t(active ? 'ux.noMatches' : 'ux.noRecords')}
    description={active ? t('ux.changeFilters') : undefined} action={reset} />
  return <div className="flex flex-wrap items-center justify-between gap-2">
    <p role="status" className="text-sm text-muted">{Number.isFinite(total) ? t('ux.results', { count: total }) : ''}</p>
    {reset}
  </div>
}
