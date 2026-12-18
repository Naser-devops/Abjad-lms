import { useTranslation } from 'react-i18next'

export default function ErrorMessage({ children, className = '', ...props }) {
  const { t } = useTranslation()
  return <p role="alert" className={`text-sm text-error ${className}`} {...props}>
    {children || t('validation:failed')}
  </p>
}
