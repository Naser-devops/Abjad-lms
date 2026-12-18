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
      <Link to="/categories" className="inline-flex min-h-11 items-center text-sm text-muted hover:text-primary hover:underline">
        {t('hero.categories')}
      </Link>
      <Link to="/instructors" className="inline-flex min-h-11 items-center text-sm text-muted hover:text-primary hover:underline">
        {t('instructors.directory')}
      </Link>
      <Link to="/about" className="inline-flex min-h-11 items-center text-sm text-muted hover:text-primary hover:underline">
        {t('about.title')}
      </Link>
      <Link to="/contact" className="inline-flex min-h-11 items-center text-sm text-muted hover:text-primary hover:underline">
        {t('contact.title')}
      </Link>
      <Link to="/faq" className="inline-flex min-h-11 items-center text-sm text-muted hover:text-primary hover:underline">
        {t('faq.link')}
      </Link>
      <Link to="/privacy-policy" className="inline-flex min-h-11 items-center text-sm text-muted hover:text-primary hover:underline">
        {t('privacy.title')}
      </Link>
      <Link to="/terms-and-conditions" className="inline-flex min-h-11 items-center text-sm text-muted hover:text-primary hover:underline">
        {t('terms.title')}
      </Link>
    </nav>
  )
}
