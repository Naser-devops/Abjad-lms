import { useEffect } from 'react'
import { House } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export default function NotFoundPage() {
  const { t } = useTranslation('public')
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <section
      aria-labelledby="not-found-title"
      className="mx-auto my-6 grid max-w-3xl justify-items-center gap-4 rounded-xl border border-border bg-surface px-5 py-12 text-center shadow-card sm:my-12 sm:px-10 sm:py-16"
    >
      <p dir="ltr" className="text-6xl leading-none font-extrabold text-primary sm:text-8xl">
        404
      </p>
      <h1 id="not-found-title" className="text-2xl sm:text-4xl">{t('notFound.title')}</h1>
      <p className="max-w-md text-muted">{t('notFound.description')}</p>
      <Link
        to="/"
        replace
        className="mt-2 inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-primary px-5 py-2 font-semibold text-on-primary hover:underline"
      >
        <House size={18} aria-hidden="true" />
        {t('notFound.home')}
      </Link>
    </section>
  )
}
