import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Card from '../../../components/common/Card'

const updatedOn = '2026-12-19'

export default function PolicyPage({ policy, sections, sectionLinks = {} }) {
  const { t, i18n } = useTranslation('public')
  const policyText = t(policy, { returnObjects: true })
  const updatedDate = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'long', timeZone: 'UTC' })
    .format(new Date(updatedOn))

  useEffect(() => {
    if (!window.location.hash) window.scrollTo(0, 0)
  }, [])

  return (
    <div className="grid gap-6 pb-8 sm:gap-8">
      <header className="rounded-xl bg-(image:--gradient-reading) px-6 py-10 text-(--paper) sm:px-10 sm:py-14 lg:px-14">
        <h1 className="text-3xl text-(--paper) sm:text-5xl">{policyText.title}</h1>
        <p className="mt-4 max-w-2xl sm:text-lg">{policyText.intro}</p>
        <p className="mt-3 text-sm">
          {t('policyLastUpdated')} <time dateTime={updatedOn}>{updatedDate}</time>
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_3fr]">
        <Card>
          <nav aria-label={policyText.contents}>
            <h2 className="text-lg">{policyText.contents}</h2>
            <ul className="mt-2">
              {sections.map(section => (
                <li key={section}>
                  <a
                    href={'#' + policy + '-' + section}
                    className="inline-flex min-h-11 items-center text-sm text-primary underline-offset-4 hover:underline"
                  >
                    {policyText.sections[section].title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </Card>

        <Card>
          <div className="grid divide-y divide-border">
            {sections.map(section => (
              <section
                key={section}
                id={policy + '-' + section}
                aria-labelledby={policy + '-' + section + '-title'}
                className="scroll-mt-4 py-5 first:pt-0 last:pb-0"
              >
                <h2 className="text-xl" id={policy + '-' + section + '-title'}>
                  {policyText.sections[section].title}
                </h2>
                <p className="mt-2 max-w-prose text-muted">
                  {policyText.sections[section].body}
                </p>
                {sectionLinks[section] && (
                  <Link to={sectionLinks[section].to} className="mt-2 inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline">
                    {t(sectionLinks[section].label)}
                  </Link>
                )}
              </section>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
