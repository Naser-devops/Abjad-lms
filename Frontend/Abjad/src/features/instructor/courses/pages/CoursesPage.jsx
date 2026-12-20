import { useSearchParams } from 'react-router-dom'
import FilterSummary from '../../../../components/tables/FilterSummary'
import { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Plus } from 'lucide-react'
import PageHeader from '../../../../components/common/PageHeader'
import Button from '../../../../components/common/Button'
import Card from '../../../../components/common/Card'
import EmptyState from '../../../../components/feedback/EmptyState'
import Skeleton from '../../../../components/feedback/Skeleton'
import Pagination from '../../../../components/tables/Pagination'
import CourseFilters from '../components/CourseFilters'
import CourseCard from '../components/CourseCard'
import CourseActionDialog from '../components/CourseActionDialog'
import ContentError from '../../ContentError'
import { fetchCourses, fetchCourseOptions } from '../courseSlice'

export default function CoursesPage() {
  const { t } = useTranslation('courses')
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { items, pagination, status, error, options, optionsError, mutationStatus } = useSelector(state => state.instructorCourses)
  const [query, setQuery] = useSearchParams()
  const filters = useMemo(() => ({ search: query.get('search') ?? '', category_id: query.get('category_id') ?? '',
    level_id: query.get('level_id') ?? '', status: query.get('status') ?? '',
    sort_by: query.get('sort_by') || 'created_at', sort_dir: query.get('sort_dir') || 'desc',
    page: Math.max(1, Number.parseInt(query.get('page'), 10) || 1), per_page: 12 }), [query])
  const filtered = Boolean(filters.search || filters.category_id || filters.level_id || filters.status ||
    filters.sort_by !== 'created_at' || filters.sort_dir !== 'desc')
  const [refresh, setRefresh] = useState(0)
  const [confirmation, setConfirmation] = useState(null)
  const loading = status === 'idle' || status === 'loading'
  const busy = mutationStatus === 'loading'

  useEffect(() => {
    const request = dispatch(fetchCourseOptions())
    return () => request.abort()
  }, [dispatch])

  useEffect(() => {
    let request
    const timer = setTimeout(() => { request = dispatch(fetchCourses(filters)) }, 250)
    return () => { clearTimeout(timer); request?.abort() }
  }, [dispatch, filters, refresh])

  function change(key, value) {
    const next = new URLSearchParams(query)
    if (value) next.set(key, String(value))
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setQuery(next, { replace: key !== 'page' })
  }

  function refreshList(action) {
    if (action === 'delete' && items.length === 1 && filters.page > 1) change('page', filters.page - 1)
    else setRefresh(value => value + 1)
  }

  return <div className="space-y-6">
    <PageHeader title={t('title')} description={t('subtitle')} actions={
      <Button startIcon={<Plus size={18} />} onClick={() => navigate('/instructor/courses/create')}>{t('create')}</Button>
    } />
    <Card>
      <CourseFilters filters={filters} options={options} onChange={change} />
      <FilterSummary total={loading || error ? undefined : pagination?.total} active={filtered} onClear={() => setQuery({})} />
      {optionsError && <ContentError error={optionsError} onRetry={() => dispatch(fetchCourseOptions())} />}
    </Card>
    {loading ? <Card><Skeleton lines={6} /></Card> : error ? <Card><ContentError error={error} onRetry={refreshList} /></Card> :
      items.length ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {items.map(course => <CourseCard key={course.id} course={course} busy={busy} returnQuery={query.toString()}
          onAction={(course, action) => setConfirmation({ course, action })} />)}
      </div> : <Card>{filtered ? <FilterSummary active onClear={() => setQuery({})} empty /> :
        <EmptyState title={t('empty')} description={t('emptyHint')} action={<Button
          onClick={() => navigate('/instructor/courses/create')}>{t('common:ux.firstCourse')}</Button>} />}</Card>}
    {pagination && <Pagination meta={pagination} disabled={loading || !!error} onPageChange={page => change('page', page)} />}
    <CourseActionDialog confirmation={confirmation} onClose={() => setConfirmation(null)} onSuccess={refreshList} />
  </div>
}
