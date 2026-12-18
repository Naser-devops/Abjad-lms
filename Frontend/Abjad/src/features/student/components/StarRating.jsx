import { useId } from 'react'
import { Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export default function StarRating({ value, onChange, readOnly = false, label }) {
  const { t } = useTranslation()
  const name = useId()

  if (readOnly) {
    if (value == null) return <p className="text-sm text-muted">{label} · {t('reviewUnrated')}</p>
    return (
      <div className="space-y-1">
        <p className="text-sm text-muted">{label}</p>
        <div className="flex flex-wrap items-center gap-2">
          <span aria-hidden="true" className="flex gap-1 text-primary">
            {[1, 2, 3, 4, 5].map(star => <Star key={star} size={18} fill={star <= Math.round(Number(value)) ? 'currentColor' : 'none'} />)}
          </span>
          <span>{t('reviewOutOfFive', { value: Number(value).toFixed(1) })}</span>
        </div>
      </div>
    )
  }

  return (
    <fieldset className="space-y-2">
      <legend className="font-medium text-heading">{label}</legend>
      <div className="flex flex-wrap gap-1">
        {[1, 2, 3, 4, 5].map(function (star) {
          return (
            <label key={star} className="relative inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-sm text-primary focus-within:ring-2 focus-within:ring-primary">
              <input type="radio" className="sr-only" name={name} value={star} checked={Number(value) === star}
                onChange={() => onChange(star)} aria-label={t('reviewStarLabel', { value: star })} />
              <Star size={23} aria-hidden="true" fill={star <= Number(value) ? 'currentColor' : 'none'} />
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
