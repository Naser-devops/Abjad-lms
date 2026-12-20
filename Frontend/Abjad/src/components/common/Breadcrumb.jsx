import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export default function Breadcrumb({ items, ...props }) {
  const { t } = useTranslation()
  if (!items.length) return null
  return <nav aria-label={t('trail')} {...props}>
    <ol className="flex flex-wrap items-center gap-2">
      {items.map(({ label, to }, index) => <li key={index} className="flex items-center gap-2">
        {index > 0 && <ChevronRight size={16} className="rtl:rotate-180" />}
        {to ? <Link className="hover:underline" to={to}><bdi>{label}</bdi></Link> :
          <span aria-current={index === items.length - 1 ? 'page' : undefined}><bdi>{label}</bdi></span>}
      </li>)}
    </ol>
  </nav>
}
