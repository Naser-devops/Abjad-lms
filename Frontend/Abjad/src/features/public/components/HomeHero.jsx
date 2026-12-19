import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import learnerSmall from '../../../assets/abjad-learner-600.jpg'
import learnerLarge from '../../../assets/abjad-learner-1200.jpg'

export default function HomeHero({ canTakePlacement }) {
  const { t } = useTranslation('public')

  return (
    <section className="home-hero" aria-labelledby="home-title">
      <div className="home-hero-copy" data-home-intro>
        <h1 id="home-title">
          {t('hero.title')}{' '}
          <span>{t('hero.highlight')}</span>
        </h1>
        <p className="home-hero-description">{t('hero.description')}</p>
        <div className="flex flex-wrap gap-3">
          {canTakePlacement && (
            <Link className="home-hero-link" to="/student/placement-test">
              {t('hero.placement')} <ArrowRight className="rtl:rotate-180" size={18} aria-hidden="true" />
            </Link>
          )}
          <Link className={'home-hero-link' + (canTakePlacement ? ' home-hero-link-outline' : '')} to="/courses">
            {t('hero.courses')}
          </Link>
        </div>
      </div>
      <div className="home-hero-art" data-home-intro aria-hidden="true">
        <img
          src={learnerLarge}
          srcSet={learnerSmall + ' 600w, ' + learnerLarge + ' 1200w'}
          sizes="(min-width: 80rem) 650px, (min-width: 48rem) 50vw, calc(100vw - 2rem)"
          width={1200}
          height={900}
          fetchPriority="high"
          alt=""
        />
        <span className="home-hero-letter" lang="ar">أ</span>
      </div>
    </section>
  )
}
