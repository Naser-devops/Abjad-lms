import { RotateCw, Wrench } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Button from '../../../components/common/Button'

export default function MaintenancePage() {
  const { t } = useTranslation('public')

  return (
    <section
      aria-labelledby="maintenance-title"
      className="mx-auto my-6 grid max-w-3xl justify-items-center gap-4 rounded-xl border border-border bg-surface px-5 py-12 text-center shadow-card sm:my-12 sm:px-10 sm:py-16"
    >
      <span className="grid size-14 place-items-center rounded-full bg-surface-hover text-primary">
        <Wrench size={26} aria-hidden="true" />
      </span>
      <h1 id="maintenance-title" className="text-2xl sm:text-4xl">
        <bdi>503</bdi> · {t('maintenance.title')}
      </h1>
      <p className="max-w-md text-muted">{t('maintenance.description')}</p>
      <Button
        className="mt-2"
        size="lg"
        startIcon={<RotateCw size={18} aria-hidden="true" />}
        onClick={() => window.location.reload()}
      >
        {t('retry')}
      </Button>
    </section>
  )
}
