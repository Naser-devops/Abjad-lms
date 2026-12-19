import { ArrowRight, BookOpen, ChevronDown, ClipboardCheck, Mic } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export default function LearningFeatures({ canTakePlacement }) {
  const { t } = useTranslation('public')

  const shortcuts = [
    { Icon: ClipboardCheck, title: 'placement', to: canTakePlacement ? '/student/placement-test' : null },
    { Icon: BookOpen, title: 'courses', to: '/courses' },
    { Icon: Mic, title: 'tutor' },
  ]

  return (
    <section aria-labelledby="home-learning-tools" data-home-reveal>
      <h2 className="home-section-title home-section-title-centered" id="home-learning-tools">{t('landing.startTitle')}</h2>
      <ul className="home-shortcuts">
        {shortcuts.map(({ Icon, title, to }) => {
          const label = t('landing.shortcuts.' + title)
          const content = <>
            <Icon className="home-shortcut-icon" size={32} strokeWidth={1.6} aria-hidden="true" />
            <span>{label}</span>
          </>
          return (
            <li key={title} className={'home-shortcut home-shortcut-' + title}>
              {to ? (
                <Link to={to} className="home-shortcut-content">
                  {content}
                  <ArrowRight className="home-shortcut-arrow rtl:rotate-180" size={18} aria-hidden="true" />
                </Link>
              ) : title === 'tutor' ? (
                <details className="group">
                  <summary className="home-shortcut-content cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                    {content}
                    <ChevronDown className="home-shortcut-arrow transition-transform group-open:rotate-180 motion-reduce:transition-none" size={18} aria-hidden="true" />
                  </summary>
                  <p className="px-4 pb-4 text-sm text-muted">{t('learningTools.tutorDescription')}</p>
                </details>
              ) : (
                <div className="home-shortcut-content">{content}</div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
