import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

const linkStyle = 'inline-flex min-h-11 items-center text-sm text-muted hover:text-primary hover:underline underline-offset-4'

export default function HomeFooterLinks() {
  const { t } = useTranslation('public')

  return (
    <nav aria-label={t('footer.links')}>
      <ul className="flex flex-wrap items-center gap-x-4 sm:gap-x-6">
        <li><Link to="/#home-contact" className={linkStyle}>{t('contact.title')}</Link></li>
        <li><Link to="/privacy-policy" className={linkStyle}>{t('privacy.title')}</Link></li>
        <li><Link to="/terms-and-conditions" className={linkStyle}>{t('terms.title')}</Link></li>
      </ul>
    </nav>
  )
}
