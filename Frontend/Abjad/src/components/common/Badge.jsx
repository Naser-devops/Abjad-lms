import { Check, Clock, Info, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

const tones = {
  success: ['text-success', Check],
  warning: ['text-warning', Clock],
  error: ['text-error', X],
  info: ['text-info', Info],
  neutral: ['text-muted', Info],
}

export default function Badge({ tone = 'neutral', icon, children, className = '', ...props }) {
  const { t } = useTranslation()
  const [color, Icon] = tones[tone]
  return <span className={`ui-badge ui-badge-${tone} inline-flex items-center gap-1 rounded-sm bg-surface px-2 py-1 text-sm font-medium ring-1 ring-border ${color} ${className}`} {...props}>
    {icon ?? <Icon size={16} />}{children ?? t(tone === 'neutral' ? 'info' : tone)}
  </span>
}
