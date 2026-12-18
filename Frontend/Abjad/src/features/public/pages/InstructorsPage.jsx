import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Button from '../../../components/common/Button'
import Card from '../../../components/common/Card'
import EmptyState from '../../../components/feedback/EmptyState'
import Loader from '../../../components/feedback/Loader'
import Pagination from '../../../components/tables/Pagination'
import GeneralError from '../components/GeneralError'
import InstructorCard from '../components/InstructorCard'
import { getPublicInstructors } from '../publicApi'

function InstructorList({ page, onPageChange }) {
  const { t } = useTranslation('public')
  const [data, setData] = useState(null)
  const [status, setStatus] = useState('loading')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    getPublicInstructors(page, controller.signal).then(result => {
      if (controller.signal.aborted) return
      setData(result)
      setStatus('success')
    }).catch(() => {
      if (!controller.signal.aborted) setStatus('error')
    })
    return () => controller.abort()
  }, [page, retry])

  if (status === 'loading') return <Loader />
  if (status === 'error') {
    return <GeneralError message={t('instructors.listError')} onRetry={() => {
      setStatus('loading')
      setRetry(count => count + 1)
    }} />
  }
  if (data.data.length === 0) {
    return <Card><EmptyState title={t('instructors.listEmpty')} action={page > 1 && (
      <Button variant="outline" onClick={() => onPageChange(1)}>{t('catalog.firstPage')}</Button>
    )} /></Card>
  }
  return (
    <>
      <h2 className="text-xl">{t('instructors.all')}</h2>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.data.map(instructor => <li key={instructor.id}><InstructorCard instructor={instructor} /></li>)}
      </ul>
      <Pagination meta={data} onPageChange={onPageChange} />
    </>
  )
}

export default function InstructorsPage() {
  const { t } = useTranslation('public')
  const [query, setQuery] = useSearchParams()
  const number = Number(query.get('page'))
  const page = Number.isSafeInteger(number) && number > 0 ? number : 1

  useEffect(() => { window.scrollTo(0, 0) }, [page])

  return (
    <div className="grid gap-6 pb-8">
      <header className="rounded-lg border border-border bg-surface px-5 py-7 sm:px-8">
        <h1 className="text-3xl sm:text-4xl">{t('instructors.directory')}</h1>
        <p className="mt-2 text-muted">{t('instructors.description')}</p>
      </header>
      <InstructorList key={page} page={page} onPageChange={next => setQuery(next === 1 ? {} : { page: next })} />
      <Link className="w-fit font-semibold text-primary hover:underline" to="/courses">{t('hero.courses')}</Link>
    </div>
  )
}
