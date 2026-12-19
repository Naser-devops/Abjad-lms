import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Card from '../../../components/common/Card'
import PublicFaqList from '../components/PublicFaqList'

export default function FaqPage() {
  const { t } = useTranslation('public')

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <div className="grid gap-6 pb-8 sm:gap-8">
      <header className="rounded-xl bg-(image:--gradient-reading) px-6 py-10 text-(--paper) sm:px-10 sm:py-14 lg:px-14">
        <h1 className="text-3xl text-(--paper) sm:text-5xl">{t('faq.title')}</h1>
        <p className="mt-4 max-w-2xl sm:text-lg">{t('faq.intro')}</p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
        <PublicFaqList />

        <Card>
          <h2 className="text-lg">{t('faq.helpTitle')}</h2>
          <p className="mt-2 text-sm text-muted">{t('faq.helpDescription')}</p>
          <Link to="/contact" className="mt-2 inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline">
            {t('contact.title')}
          </Link>
        </Card>
      </div>
    </div>
  )
}
