import { useSearchParams } from 'react-router-dom'
import FilterSummary from '../../../../components/tables/FilterSummary'
import formatDate from '../../../../utils/formatDate'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Eye } from 'lucide-react'
import PageHeader from '../../../../components/common/PageHeader'
import SearchInput from '../../../../components/forms/SearchInput'
import Select from '../../../../components/forms/Select'
import Button from '../../../../components/common/Button'
import Modal from '../../../../components/common/Modal'
import Loader from '../../../../components/feedback/Loader'
import ErrorMessage from '../../../../components/feedback/ErrorMessage'
import DataTable from '../../../../components/tables/DataTable'
import Pagination from '../../../../components/tables/Pagination'
import api from '../../../../api/axios'
import getImageUrl from '../../../../utils/getImageUrl'

function CoursesPage() {
    const { t } = useTranslation('adminDashboard')
    const [query, setQuery] = useSearchParams()
    const search = query.get('search') || ''
    const status = query.get('status') || ''
    const levelId = query.get('level_id') || ''
    const instructorId = query.get('instructor_id') || ''
    const sort = query.get('sort_by') || 'created_at'
    const direction = query.get('sort_dir') || 'desc'
    const page = Math.max(1, Number.parseInt(query.get('page'), 10) || 1)
    const activeFilters = [search, status, levelId, instructorId, sort !== 'created_at', direction !== 'desc'].some(Boolean)
    const [courses, setCourses] = useState([])
    const [meta, setMeta] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [refresh, setRefresh] = useState(0)
    const [detail, setDetail] = useState(null)
    const [detailLoading, setDetailLoading] = useState(false)
    const detailThumbnail = getImageUrl(detail?.thumbnail)
    const [detailError, setDetailError] = useState('')
    const [options, setOptions] = useState({ levels: [], instructors: [] })
    const [optionsLoading, setOptionsLoading] = useState({ levels: true, instructors: true })
    const [optionsError, setOptionsError] = useState({})
    const detailRequest = useRef(null)

    function errorKey(err) {
        return err.response?.status === 401 ? 'authRequired' : 'failed'
    }

    useEffect(() => {
        const controller = new AbortController()
        async function loadOptions(key) {
            try {
                const records = []
                let lastPage = 1
                for (let page = 1; page <= lastPage; page++) {
                    const response = await api.get(`/admin/${key}`, {
                        signal: controller.signal, params: { page, per_page: 100 },
                    })
                    const paginator = response.data.data
                    if (!paginator || !Array.isArray(paginator.data)) throw new Error('Invalid response')
                    records.push(...paginator.data)
                    lastPage = paginator.last_page
                }
                if (!controller.signal.aborted) setOptions(previous => ({ ...previous, [key]: records }))
            } catch (err) {
                if (!controller.signal.aborted) setOptionsError(previous => ({ ...previous, [key]: errorKey(err) }))
            } finally {
                if (!controller.signal.aborted) setOptionsLoading(previous => ({ ...previous, [key]: false }))
            }
        }
        loadOptions('levels')
        loadOptions('instructors')
        return () => controller.abort()
    }, [])

    useEffect(() => {
        const controller = new AbortController()
        const timer = setTimeout(async () => {
            setLoading(true)
            setError('')
            try {
                const response = await api.get('/admin/courses', {
                    signal: controller.signal,
                    params: { search: search.trim() || undefined, status: status || undefined,
                        level_id: levelId || undefined, instructor_id: instructorId || undefined,
                        sort_by: sort, sort_dir: direction, page, per_page: 10 },
                })
                if (controller.signal.aborted) return
                const paginator = response.data.data
                if (!paginator || !Array.isArray(paginator.data)) throw new Error('Invalid response')
                setCourses(paginator.data)
                setMeta(paginator)
            } catch (err) {
                if (controller.signal.aborted) return
                setError(errorKey(err))
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }, 300)
        return () => { clearTimeout(timer); controller.abort() }
    }, [search, status, levelId, instructorId, sort, direction, page, refresh])

    useEffect(() => () => detailRequest.current?.abort(), [])

    function changeFilter(key, value) {
        const next = new URLSearchParams(query)
        if (value) next.set(key, value)
        else next.delete(key)
        next.delete('page')
        setLoading(true)
        setError('')
        setQuery(next, { replace: true })
    }

    function setPage(next) {
        const params = new URLSearchParams(query)
        if (next > 1) params.set('page', String(next))
        else params.delete('page')
        setQuery(params)
    }

    function retry() { setLoading(true); setError(''); setRefresh(value => value + 1) }

    function clearFilters() {
        setLoading(true)
        setError('')
        setQuery({})
    }

    async function viewCourse(id) {
        detailRequest.current?.abort()
        const controller = new AbortController()
        detailRequest.current = controller
        setDetail({ id })
        setDetailLoading(true)
        setDetailError('')
        try {
            const response = await api.get(`/admin/courses/${id}`, { signal: controller.signal })
            if (!controller.signal.aborted) setDetail(response.data.data)
        } catch (err) {
            if (!controller.signal.aborted) setDetailError(errorKey(err))
        } finally {
            if (!controller.signal.aborted) setDetailLoading(false)
        }
    }

    function closeDetail() {
        detailRequest.current?.abort()
        setDetail(null)
        setDetailError('')
        setDetailLoading(false)
    }

    const displayDate = value => value && Number.isFinite(Date.parse(value)) ? formatDate(value, { dateStyle: 'medium' }) : '—'

    function statusLabel(value) {
        return value ? t(`status.${value}`, { defaultValue: value }) : '—'
    }

    const columns = [
        { key: 'title', sortable: true, rowHeader: true, label: t('courses.titleField'), render: (title, course) => {
            const thumbnail = getImageUrl(course.thumbnail)
            return <div className="flex items-center gap-2">
                {thumbnail && <img src={thumbnail} alt="" loading="lazy" className="h-9 w-14 rounded-sm object-cover" />}
                <span dir="auto">{title}</span>
            </div>
        } },
        { key: 'instructor', label: t('courses.instructor'), render: value => value?.name ?? '—' },
        { key: 'category', label: t('courses.category'), render: value => value?.name ?? '—' },
        { key: 'level', label: t('courses.level'), render: value => value?.name ?? '—' },
        { key: 'status', mobile: true, label: t('users.status'), render: statusLabel },
        { key: 'enrollments_count', type: 'numeric', label: t('courses.enrollments') },
        { key: 'reviews_avg_course_rating', type: 'numeric', label: t('courses.rating'), render: value => value == null ? '—' : Number(value).toFixed(2) },
    ]

    const actions = course => <Button variant="ghost" size="icon" aria-label={t('courses.view') + ' · ' + course.title}
        onClick={() => viewCourse(course.id)} startIcon={<Eye size={18} />} />
    const sortOptions = ['created_at', 'title', 'published_at', 'id'].map(value => ({ value, label: t(`courses.${value}`) }))

    return <div className="space-y-6">
        <PageHeader title={t('courses.title')} />
        <div className="flex flex-wrap items-end gap-4">
            <div className="w-full max-w-sm"><SearchInput value={search} placeholder={t('courses.search')}
                onChange={event => changeFilter('search', event.target.value)} /></div>
            <div className="w-full sm:w-48"><Select label={t('users.status')} value={status}
                onChange={event => changeFilter('status', event.target.value)}
                options={[{ value: '', label: t('users.allStatuses') }, ...['draft', 'published', 'archived'].map(value => ({ value, label: statusLabel(value) }))]} /></div>
            {['levels', 'instructors'].map(key => <div key={key} className="w-full sm:w-48">
                <Select label={t(key === 'levels' ? 'courses.level' : 'courses.instructor')}
                    value={key === 'levels' ? levelId : instructorId} disabled={optionsLoading[key] || !!optionsError[key]}
                    onChange={event => changeFilter(key === 'levels' ? 'level_id' : 'instructor_id', event.target.value)}
                    options={[{ value: '', label: t(key === 'levels' ? 'courses.allLevels' : 'courses.allInstructors') },
                        ...options[key].map(item => ({ value: String(item.id), label: item.name }))]} />
                {optionsLoading[key] && <Loader />}
                {optionsError[key] && <ErrorMessage>{t(`courses.${optionsError[key]}`)}</ErrorMessage>}
            </div>)}
            <div className="w-full sm:w-48"><Select label={t('courses.sort')} value={sort} options={sortOptions}
                onChange={event => changeFilter('sort_by', event.target.value)} /></div>
            <div className="w-full sm:w-40"><Select label={t('courses.direction')} value={direction}
                options={['asc', 'desc'].map(value => ({ value, label: t(`courses.${value}`) }))}
                onChange={event => changeFilter('sort_dir', event.target.value)} /></div>
        </div>
        <FilterSummary total={loading || error ? undefined : meta?.total} active={activeFilters} onClear={clearFilters} />
        <DataTable mobileCards label={t('courses.title')} onRetry={retry}
            sort={{ key: sort, direction, onChange: key => {
                const next = new URLSearchParams(query)
                next.set('sort_by', key)
                next.set('sort_dir', sort === key && direction === 'asc' ? 'desc' : 'asc')
                next.delete('page')
                setQuery(next)
            } }} empty={<FilterSummary active={activeFilters} onClear={clearFilters} empty />} columns={columns} rows={courses} actions={actions} loading={loading} error={error ? t(`courses.${error}`) : undefined} />
        {meta && !loading && <Pagination meta={meta} onPageChange={next => { setPage(next); setLoading(true); setError('') }} />}
        <Modal open={!!detail} onClose={closeDetail} title={t('courses.view')}>
            {detailLoading ? <Loader /> : detailError ? <ErrorMessage>{t(`courses.${detailError}`)}</ErrorMessage> : detail && <div className="space-y-3">
                {detailThumbnail && <img src={detailThumbnail} alt="" className="aspect-video w-full rounded-sm object-cover" />}
                <dl className="space-y-2">
                    {[
                        ['titleField', detail.title], ['description', detail.description], ['instructor', detail.instructor?.name],
                        ['email', detail.instructor?.email], ['category', detail.category?.name], ['level', detail.level?.name],
                        ['status', statusLabel(detail.status)], ['enrollments', detail.enrollments_count],
                        ['completed', detail.completed_enrollments_count], ['rating', detail.reviews_avg_course_rating],
                        ['instructorRating', detail.instructor_rating_average], ['created_at', displayDate(detail.created_at)],
                        ['published_at', displayDate(detail.published_at)],
                    ].map(([key, value]) => <div key={key}><dt className="font-medium">{key === 'status' ? t('users.status') : t(`courses.${key}`)}</dt><dd>{value ?? '—'}</dd></div>)}
                </dl>
            </div>}
        </Modal>
    </div>
}

export default CoursesPage
