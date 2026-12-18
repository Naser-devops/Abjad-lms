import { Clock } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Card from '../../../components/common/Card'

export default function SessionExpiredPage() {
  const { t } = useTranslation('auth')
  const location = useLocation()

  return (
    <Card className="mx-auto my-6 grid max-w-3xl justify-items-center gap-4 text-center sm:my-12 sm:py-14">
      <span className="grid size-14 place-items-center rounded-full bg-surface-hover text-primary">
        <Clock size={26} aria-hidden="true" />
      </span>
      <h1 className="text-2xl sm:text-4xl">{t('expiredTitle')}</h1>
      <p className="text-muted">{t('expiredDescription')}</p>
      <Link to="/login" replace state={location.state}
        className="inline-flex min-h-12 items-center rounded-md bg-primary px-5 font-semibold text-on-primary hover:underline">
        {t('login')}
      </Link>
    </Card>
  )
}
