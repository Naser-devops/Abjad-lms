import { useTranslation } from 'react-i18next'

export default function Skeleton({ lines = 1, className = '', ...props }) {
  const { t } = useTranslation()
  return <div role="status" className={`grid gap-3 py-2 ${className}`} {...props}>
    <span className="sr-only">{t('loading')}</span>
    {Array.from({ length: lines }, (_, i) =>
      <div key={i} className="h-4 animate-pulse rounded-sm bg-border last:w-3/4" />)}
  </div>
}
