import { LoaderCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'

const variants = {
  primary: 'bg-primary text-on-primary enabled:hover:bg-interactive',
  secondary: 'bg-surface-hover text-primary enabled:hover:underline',
  outline: 'border border-control-border text-heading enabled:hover:bg-surface-hover',
  ghost: 'enabled:hover:bg-surface-hover enabled:hover:text-primary',
  danger: 'bg-danger text-on-danger enabled:hover:underline',
}
const sizes = { sm: 'px-3 text-sm', md: 'px-4', lg: 'min-h-12 px-6 text-lg', icon: 'size-11 shrink-0' }

export default function Button({
  variant = 'primary', size = 'md', loading, disabled, startIcon, endIcon,
  fullWidth, type = 'button', className = '', children, ...props
}) {
  const { t } = useTranslation()
  return (
    <button type={type} disabled={disabled || loading} aria-busy={loading} {...props}
      className={`ui-button ui-button-${variant} inline-flex min-h-11 max-w-full items-center justify-center gap-2 rounded-sm font-semibold
        disabled:bg-disabled disabled:text-muted disabled:ring-1 disabled:ring-border
        ${variants[variant]} ${sizes[size]} ${fullWidth ? 'w-full' : ''} ${className}`}>
      {loading ? <LoaderCircle size={18} className="animate-spin" aria-hidden /> : startIcon}
      {children && <span className="min-w-0">{children}</span>}
      {loading ? <span className="sr-only">{t('loading')}</span> : endIcon}
    </button>
  )
}
