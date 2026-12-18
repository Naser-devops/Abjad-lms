import { LoaderCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export default function Loader({ label, className = '', ...props }) {
  const { t } = useTranslation()
  return <div role="status" className={`flex items-center justify-center gap-2 p-4 ${className}`} {...props}>
    <LoaderCircle className="animate-spin" size={20} />{label || t('loading')}
  </div>
}
