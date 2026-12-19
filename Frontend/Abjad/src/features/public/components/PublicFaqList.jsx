import { ChevronDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'

const questions = ['audience', 'start', 'choice', 'outline', 'language', 'progress']

export default function PublicFaqList() {
  const { t } = useTranslation('public')

  return (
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
  )
}
