import { Inbox } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export default function EmptyState({ icon = <Inbox />, title, description, action, className = '', ...props }) {
  const { t } = useTranslation()
  return <div className={`grid justify-items-center gap-2 p-6 text-center ${className}`} {...props}>
    <span className="rounded-md bg-surface-hover p-3 text-primary">{icon}</span>
    <strong className="text-heading">{title || t('empty')}</strong>
    {description && <p className="text-sm text-muted">{description}</p>}
    {action}
  </div>
}
