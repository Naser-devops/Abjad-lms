import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

export default function HomeFooterLinks() {
  const { t } = useTranslation('public')

  return (
    <nav aria-label={t('footer.links')} className="flex flex-wrap gap-x-6">
      <a href="/#home-learning" className="inline-flex min-h-11 items-center text-sm text-muted hover:text-primary hover:underline">
        {t('learning.title')}
      </a>
      <Link to="/courses" className="inline-flex min-h-11 items-center text-sm text-muted hover:text-primary hover:underline">
        {t('hero.courses')}
      </Link>
      <a href="/#home-categories" className="inline-flex min-h-11 items-center text-sm text-muted hover:text-primary hover:underline">
        {t('hero.categories')}
      </a>
    </nav>
  )
}
