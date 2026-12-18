import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Button from '../../../components/common/Button'
import Card from '../../../components/common/Card'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import Loader from '../../../components/feedback/Loader'
import Pagination from '../../../components/tables/Pagination'
import CourseCard from '../components/CourseCard'
import CourseFilters from '../components/CourseFilters'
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
          key={JSON.stringify([search, categoryId, levelId, requestVersion])}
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
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <ErrorMessage>{t('catalog.filterError')}</ErrorMessage>
            <Button variant="outline" onClick={() => {
              setOptionsStatus('loading')
              setOptionsRetry(version => version + 1)
            }}>{t('retry')}</Button>
          </div>
        )}
      </Card>

      <section aria-labelledby="catalog-results" aria-busy={status === 'loading'}>
        <h2 id="catalog-results" className="mb-4 text-xl">
          {t(hasFilters ? 'catalog.searchResults' : 'catalog.allCourses')}
        </h2>
        {(status === 'idle' || status === 'loading') && <Loader />}
        {status === 'error' && (
          <div className="grid justify-items-start gap-3">
            <ErrorMessage>{t('courses.error')}</ErrorMessage>
            <Button variant="outline" onClick={() => setRequestVersion(version => version + 1)}>{t('retry')}</Button>
          </div>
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
