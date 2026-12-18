import { ArrowRight, Layers } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export default function CategoryCard({ category }) {
  const { t } = useTranslation('public')

  return (
    <Link
      to={'/courses?category_id=' + encodeURIComponent(category.id)}
      aria-label={t('categoryCatalog.openNamed', { name: category.name })}
      className="flex h-full flex-col gap-4 rounded-lg border border-border bg-surface p-5 shadow-card transition-colors hover:border-primary motion-reduce:transition-none sm:p-6"
    >
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-md bg-surface-hover text-primary">
          <Layers size={21} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 className="text-xl" dir="auto">{category.name}</h3>
          {category.description && <p className="mt-1 line-clamp-2 text-sm text-muted" dir="auto">{category.description}</p>}
        </div>
      </div>
      <span className="mt-auto inline-flex items-center gap-2 text-sm font-semibold text-primary">
        {t('categoryCatalog.open')} <ArrowRight size={16} className="rtl:rotate-180" aria-hidden="true" />
      </span>
    </Link>
  )
}
