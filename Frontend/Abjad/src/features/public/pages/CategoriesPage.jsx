import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Button from '../../../components/common/Button'
import Card from '../../../components/common/Card'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import Loader from '../../../components/feedback/Loader'
import Pagination from '../../../components/tables/Pagination'
import CategoryCard from '../components/CategoryCard'
import { getCategoryCatalog } from '../publicApi'

function CategoryResults({ page, onPageChange }) {
  const { t } = useTranslation('public')
  const [result, setResult] = useState(null)
  const [status, setStatus] = useState('loading')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    getCategoryCatalog(page, controller.signal)
      .then(data => {
        setResult(data)
        setStatus('success')
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus('error')
      })
    return () => controller.abort()
  }, [page, retry])

  return (
    <section aria-labelledby="category-results" aria-busy={status === 'loading'}>
      <h2 className="mb-4 text-xl" id="category-results">{t('categoryCatalog.listTitle')}</h2>
      {status === 'loading' && <Loader />}
      {status === 'error' && (
        <div className="grid justify-items-start gap-3">
          <ErrorMessage>{t('categories.error')}</ErrorMessage>
          <Button variant="outline" onClick={() => {
            setStatus('loading')
            setRetry(count => count + 1)
          }}>{t('retry')}</Button>
        </div>
      )}
      {status === 'success' && result.data.length === 0 && (
        <Card>
          <EmptyState
            title={t(page > 1 ? 'categoryCatalog.emptyPage' : 'categories.empty')}
            action={page > 1 && (
              <Button variant="outline" onClick={() => onPageChange(1)}>{t('catalog.firstPage')}</Button>
            )}
          />
        </Card>
      )}
      {status === 'success' && result.data.length > 0 && (
        <div className="grid gap-6">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {result.data.map(category => (
              <li key={category.id}><CategoryCard category={category} /></li>
            ))}
          </ul>
          <Pagination meta={result} onPageChange={onPageChange} />
        </div>
      )}
    </section>
  )
}

export default function CategoriesPage() {
  const { t } = useTranslation('public')
  const [searchParams, setSearchParams] = useSearchParams()
  const pageNumber = Number(searchParams.get('page'))
  const page = Number.isSafeInteger(pageNumber) && pageNumber > 0 ? pageNumber : 1

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [page])

  function changePage(nextPage) {
    setSearchParams(nextPage === 1 ? {} : { page: nextPage })
  }

  return (
    <div className="grid gap-6 pb-8">
      <header className="rounded-lg border border-border bg-surface px-5 py-7 sm:px-8">
        <h1 className="text-3xl sm:text-4xl">{t('categories.title')}</h1>
        <p className="mt-2 text-muted">{t('categoryCatalog.description')}</p>
      </header>
      <CategoryResults key={page} page={page} onPageChange={changePage} />
    </div>
  )
}
