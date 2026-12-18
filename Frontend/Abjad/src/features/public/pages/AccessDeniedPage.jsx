import { useEffect } from 'react'
import { House, LockKeyhole } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export default function AccessDeniedPage() {
  const { t } = useTranslation('public')

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <section
      aria-labelledby="access-denied-title"
      className="mx-auto my-6 grid max-w-3xl justify-items-center gap-4 rounded-xl border border-border bg-surface px-5 py-12 text-center shadow-card sm:my-12 sm:px-10 sm:py-16"
    >
      <span className="grid size-14 place-items-center rounded-full bg-surface-hover text-primary">
        <LockKeyhole size={26} aria-hidden="true" />
      </span>
      <h1 id="access-denied-title" className="text-2xl sm:text-4xl">
        <bdi>403</bdi> · {t('accessDenied.title')}
      </h1>
      <p className="max-w-md text-muted">{t('accessDenied.description')}</p>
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
