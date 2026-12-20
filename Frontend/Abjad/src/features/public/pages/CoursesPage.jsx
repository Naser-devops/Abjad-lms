import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Button from '../../../components/common/Button'
import Card from '../../../components/common/Card'
import EmptyState from '../../../components/feedback/EmptyState'
import Loader from '../../../components/feedback/Loader'
import Pagination from '../../../components/tables/Pagination'
import CourseCard from '../components/CourseCard'
import CourseFilters from '../components/CourseFilters'
import GeneralError from '../components/GeneralError'
import { getCourseFilterOptions } from '../publicApi'
import { loadCourseCatalog } from '../slices/coursesSlice'

export default function CoursesPage() {
  const { t } = useTranslation('public')
  const dispatch = useDispatch()
  const [searchParams, setSearchParams] = useSearchParams()
  const { result, status } = useSelector(state => state.courses.catalog)
  const [options, setOptions] = useState({ categories: [], levels: [] })
  const [optionsStatus, setOptionsStatus] = useState('loading')
  const [optionsRetry, setOptionsRetry] = useState(0)
  const [requestVersion, setRequestVersion] = useState(0)

  const search = (searchParams.get('search') || '').trim().slice(0, 200)
  const categoryId = searchParams.get('category_id') || ''
  const levelId = searchParams.get('level_id') || ''
  const pageNumber = Number(searchParams.get('page'))
  const page = Number.isSafeInteger(pageNumber) && pageNumber > 0 ? pageNumber : 1
  const hasFilters = Boolean(search || categoryId || levelId)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    const request = dispatch(loadCourseCatalog({
      search: search || undefined,
      category_id: categoryId || undefined,
      level_id: levelId || undefined,
      page,
      per_page: 9,
    }))
    return () => request.abort()
  }, [dispatch, search, categoryId, levelId, page, requestVersion])

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      getCourseFilterOptions('/categories', controller.signal),
      getCourseFilterOptions('/levels', controller.signal),
    ]).then(([categories, levels]) => {
      setOptions({ categories, levels })
      setOptionsStatus('success')
    }).catch(() => {
      if (!controller.signal.aborted) setOptionsStatus('error')
    })

    return () => controller.abort()
  }, [optionsRetry])

  function applyFilters(filters) {
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(filters)) {
      if (value) params.set(key, value)
    }
    setSearchParams(params)
  }

  function changePage(nextPage) {
    const params = new URLSearchParams(searchParams)
    if (nextPage === 1) params.delete('page')
    else params.set('page', nextPage)
    setSearchParams(params)
  }

  return (
    <div className="grid gap-6 pb-8">
      <header className="rounded-lg border border-border bg-surface px-5 py-7 sm:px-8">
        <h1 className="text-3xl sm:text-4xl">{t('catalog.title')}</h1>
        <p className="mt-2 text-muted">{t('catalog.description')}</p>
      </header>

      <Card>
        <CourseFilters
          filters={{ search, category_id: categoryId, level_id: levelId }}
          categories={options.categories}
          levels={options.levels}
          onSearch={applyFilters}
          onClear={() => {
            applyFilters({})
            setRequestVersion(version => version + 1)
          }}
        />
        {optionsStatus === 'loading' && <Loader />}
        {optionsStatus === 'error' && (
          <GeneralError
            className="mt-4"
            message={t('catalog.filterError')}
            onRetry={() => {
              setOptionsStatus('loading')
              setOptionsRetry(version => version + 1)
            }}
          />
        )}
      </Card>

      <section aria-labelledby="catalog-results" aria-busy={status === 'loading'}>
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="catalog-results" className="text-xl">{t(hasFilters ? 'catalog.searchResults' : 'catalog.allCourses')}</h2>
          <p className="text-sm text-muted" role="status">
            {status === 'success' && t('catalog.resultCount', { count: result.total })}
          </p>
        </div>
        {(status === 'idle' || status === 'loading') && <Loader />}
        {status === 'error' && (
          <GeneralError message={t('courses.error')} onRetry={() => setRequestVersion(version => version + 1)} />
        )}
        {status === 'success' && result.data.length === 0 && (
          <Card>
            <EmptyState
              title={t(hasFilters ? 'catalog.noMatches' : 'courses.empty')}
              action={hasFilters && <Button variant="outline" onClick={() => applyFilters({})}>{t('catalog.clear')}</Button>}
            />
          </Card>
        )}
        {status === 'success' && result.data.length > 0 && (
          <div className="grid gap-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {result.data.map(course => <CourseCard key={course.id} course={course} />)}
            </div>
            <Pagination meta={result} onPageChange={changePage} />
          </div>
        )}
        {status === 'success' && result.data.length === 0 && page > 1 && (
          <Button className="mt-4" variant="outline" onClick={() => changePage(1)}>{t('catalog.firstPage')}</Button>
        )}
      </section>
    </div>
  )
}
