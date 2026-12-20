import { ArrowRight, BookOpen, ClipboardCheck, Mic } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export default function LearningFeatures({ canTakePlacement }) {
  const { t } = useTranslation('public')

  const shortcuts = [
    ...(canTakePlacement ? [{ Icon: ClipboardCheck, title: 'placement', to: '/student/placement-test' }] : []),
    { Icon: BookOpen, title: 'courses', to: '/courses' },
    { Icon: Mic, title: 'tutor', to: '/ai-tutor' },
  ]

  return (
    <section aria-labelledby="home-learning-tools" data-home-reveal>
      <h2 className="home-section-title home-section-title-centered" id="home-learning-tools">{t('landing.startTitle')}</h2>
      <ul className="home-shortcuts">
        {shortcuts.map(({ Icon, title, to }) => {
          return (
            <li key={title} className={'home-shortcut home-shortcut-' + title}>
              <Link to={to} className="home-shortcut-content">
                <Icon className="home-shortcut-icon" size={32} strokeWidth={1.6} aria-hidden="true" />
                <span>{t('landing.shortcuts.' + title)}
                  {title === 'tutor' && <small className="mt-1 block text-sm font-normal text-muted">{t('learningTools.tutorDescription')}</small>}
                </span>
                <ArrowRight className="home-shortcut-arrow rtl:rotate-180" size={18} aria-hidden="true" />
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
