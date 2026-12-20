import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'

export default function FormErrorSummary({ errors, attempts, fields }) {
  const { t } = useTranslation()
  const summary = useRef(null)
  const invalid = Object.keys(errors).filter(name => fields[name])
  const hasErrors = invalid.length > 0

  useEffect(() => {
    if (attempts && hasErrors) summary.current?.focus()
  }, [attempts, hasErrors])

  if (!attempts || !hasErrors) return null
  return <section ref={summary} tabIndex={-1} className="rounded-md border border-error p-4 text-error">
    <h2 className="text-base">{t('ux.fixErrors')}</h2>
    <ul className="list-disc ps-6">
      {invalid.map(name => <li key={name}><a href={'#author-' + name} className="inline-flex min-h-11 items-center underline"
        onClick={event => {
          event.preventDefault()
          document.getElementById('author-' + name)?.focus()
        }}>{fields[name]} · {errors[name].message}</a></li>)}
    </ul>
  </section>
}
