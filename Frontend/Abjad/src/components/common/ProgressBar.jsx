import { useTranslation } from 'react-i18next'

export default function ProgressBar({ label, value, max = 100, className = '', ...props }) {
  const { t } = useTranslation()
  return <progress aria-label={label || t('progress')} value={value} max={max}
    className={`h-3 w-full accent-primary ${className}`} {...props} />
}
