import { CircleAlert, RotateCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Button from '../../../components/common/Button'

export default function GeneralError({ message, onRetry, className = '', language }) {
  const { t } = useTranslation('public', { lng: language })

  return (
    <div className={'flex flex-col items-start gap-4 rounded-lg border border-border bg-surface p-5 sm:flex-row sm:flex-wrap sm:items-center sm:p-6 ' + className}>
      <div role="alert" className="flex min-w-0 flex-1 items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-surface-hover text-error">
          <CircleAlert size={20} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="font-semibold text-heading">{t('generalError.title')}</p>
          <p className="mt-1 text-sm text-muted">{message}</p>
        </div>
      </div>
      <Button type="button" variant="outline" onClick={onRetry} startIcon={<RotateCw size={16} aria-hidden="true" />}>
        {t('retry')}
      </Button>
    </div>
  )
}
