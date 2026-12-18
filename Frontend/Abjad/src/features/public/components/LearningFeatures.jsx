import { Compass, Mic } from 'lucide-react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Card from '../../../components/common/Card'

export default function LearningFeatures() {
  const { t } = useTranslation('public')
  const { role, status } = useSelector(state => state.auth)
  const showPlacementLink = status !== 'checking' && (status !== 'authenticated' || role === 'student')

  return (
    <section aria-labelledby="home-learning-tools">
      <h2 className="home-section-title" id="home-learning-tools">{t('learningTools.title')}</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="home-card grid content-start justify-items-start gap-3">
          <span className="home-icon"><Compass size={22} aria-hidden="true" /></span>
          <h3 className="text-xl">{t('learningTools.placementTitle')}</h3>
          <p className="max-w-prose text-muted">{t('learningTools.placementDescription')}</p>
          {showPlacementLink && (
            <Link to="/student/placement" className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 font-semibold text-on-primary hover:underline">
              {t(role === 'student' ? 'learningTools.placementLink' : 'learningTools.placementGuestLink')}
            </Link>
          )}
        </Card>
        <Card className="home-card grid content-start justify-items-start gap-3">
          <span className="home-icon"><Mic size={22} aria-hidden="true" /></span>
          <h3 className="text-xl">{t('learningTools.tutorTitle')}</h3>
          <p className="max-w-prose text-muted">{t('learningTools.tutorDescription')}</p>
        </Card>
      </div>
    </section>
  )
}
