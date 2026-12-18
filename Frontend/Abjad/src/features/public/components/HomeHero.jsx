import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export default function HomeHero() {
  const { t } = useTranslation('public')

  return (
    <section className="home-hero" aria-labelledby="home-title">
      <div className="home-hero-copy">
        <p className="home-eyebrow">{t('hero.eyebrow')}</p>
        <h1 id="home-title">
          {t('hero.title')}{' '}
          <span>{t('hero.highlight')}</span>
        </h1>
        <p className="home-hero-description">{t('hero.description')}</p>
        <div className="flex flex-wrap gap-3">
          <Link className="home-hero-link" to="/courses">
            {t('hero.courses')} <ArrowRight className="rtl:rotate-180" size={18} aria-hidden="true" />
          </Link>
          <a className="home-hero-link home-hero-link-outline" href="#home-categories">
            {t('hero.categories')}
          </a>
        </div>
      </div>
      <div className="home-hero-art" aria-hidden="true">
        <div className="home-hero-arch">
          <span className="home-hero-letter" lang="ar" dir="rtl">أ</span>
          <span className="home-hero-greeting" lang="ar" dir="rtl">أهلًا وسهلًا</span>
        </div>
      </div>
    </section>
  )
}
