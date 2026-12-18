import { useEffect } from 'react'
import { ArrowRight, BookOpen, ChartNoAxesColumn, Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Card from '../../../components/common/Card'

const learningFeatures = [
  { id: 'levels', Icon: Compass },
  { id: 'lessons', Icon: BookOpen },
  { id: 'progress', Icon: ChartNoAxesColumn },
]

export default function AboutPage() {
  const { t } = useTranslation('public')

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <div className="grid gap-10 pb-8 sm:gap-12">
      <header className="rounded-xl bg-(image:--gradient-reading) px-6 py-10 text-(--paper) sm:px-10 sm:py-14 lg:px-14">
        <h1 className="text-3xl text-(--paper) sm:text-5xl">{t('about.title')}</h1>
        <p className="mt-4 max-w-2xl text-base sm:text-lg">{t('about.intro')}</p>
        <Link
          to="/courses"
          className="mt-6 inline-flex min-h-12 flex-wrap items-center gap-2 rounded-md bg-(--mint) px-5 py-2 font-semibold text-(--deep) transition-colors hover:bg-(--soft) focus-visible:outline-(--mint) motion-reduce:transition-none"
        >
          {t('hero.courses')} <ArrowRight size={18} className="rtl:rotate-180" aria-hidden="true" />
        </Link>
      </header>

      <section className="grid gap-3 lg:grid-cols-[1fr_2fr] lg:gap-10" aria-labelledby="about-purpose">
        <h2 className="text-2xl sm:text-3xl" id="about-purpose">{t('about.purposeTitle')}</h2>
        <p className="max-w-2xl text-muted sm:text-lg">{t('about.purpose')}</p>
      </section>

      <section aria-labelledby="about-learning">
        <h2 className="mb-4 text-2xl sm:text-3xl" id="about-learning">{t('about.learningTitle')}</h2>
        <ul className="grid gap-4 md:grid-cols-3">
          {learningFeatures.map(({ id, Icon }) => (
            <li key={id}>
              <Card className="h-full">
                <span className="inline-grid size-11 place-items-center rounded-md bg-surface-hover text-primary">
                  <Icon size={21} aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-lg">{t('about.' + id + '.title')}</h3>
                <p className="mt-2 text-sm text-muted">{t('about.' + id + '.description')}</p>
              </Card>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
