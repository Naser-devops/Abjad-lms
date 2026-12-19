import { useTranslation } from 'react-i18next'
import Card from '../../../components/common/Card'
import TalkingAvatarDemo from '../components/TalkingAvatarDemo'

export default function TutorPage() {
  const { t } = useTranslation('public')
  return (
    <section className="mx-auto grid max-w-3xl gap-5" aria-labelledby="tutor-title">
      <header>
        <h1 id="tutor-title" className="text-3xl sm:text-4xl">{t('landing.shortcuts.tutor')}</h1>
        <p className="mt-2 text-muted">{t('tutor.description')}</p>
      </header>
      <Card><TalkingAvatarDemo /></Card>
    </section>
  )
}
