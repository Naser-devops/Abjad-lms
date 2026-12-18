import { useTranslation } from 'react-i18next'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import Button from '../common/Button'

export default function Pagination({ meta, onPageChange, disabled, className = '', ...props }) {
  const { t } = useTranslation()
  const { current_page: page, last_page: total } = meta
  if (total <= 1) return null
  return <nav aria-label={t('pagination')} className={`flex flex-wrap items-center justify-center gap-2 ${className}`} {...props}>
    <Button variant="outline" size="icon" disabled={disabled || page <= 1} aria-label={t('previous')}
      onClick={() => onPageChange(page - 1)} startIcon={<ChevronLeft className="rtl:rotate-180" />} />
    <span aria-live="polite" className="tabular-nums">{t('page', { page, total })}</span>
    <Button variant="outline" size="icon" disabled={disabled || page >= total} aria-label={t('next')}
      onClick={() => onPageChange(page + 1)} startIcon={<ChevronRight className="rtl:rotate-180" />} />
  </nav>
}
