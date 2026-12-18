import { useEffect } from 'react'
import { ChevronDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Card from '../../../components/common/Card'

const questions = ['audience', 'start', 'choice', 'outline', 'language', 'progress']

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
        <div className="grid gap-3">
          {questions.map(question => (
            <details key={question} className="group min-w-0 rounded-lg border border-border bg-surface shadow-card">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-lg px-5 py-4 font-semibold text-heading hover:bg-surface-hover group-open:text-primary sm:px-6 [&::-webkit-details-marker]:hidden">
                <span>{t('faq.questions.' + question + '.question')}</span>
                <ChevronDown
                  size={20}
                  className="shrink-0 text-primary transition-transform group-open:rotate-180 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </summary>
              <p className="px-5 pb-5 text-muted sm:px-6">
                {t('faq.questions.' + question + '.answer')}
              </p>
            </details>
          ))}
        </div>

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
