import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Eye } from 'lucide-react'
import PageHeader from '../../../../components/common/PageHeader'
import SearchInput from '../../../../components/forms/SearchInput'
import Select from '../../../../components/forms/Select'
import Input from '../../../../components/forms/Input'
import Button from '../../../../components/common/Button'
import Modal from '../../../../components/common/Modal'
import ConfirmDialog from '../../../../components/feedback/ConfirmDialog'
import Loader from '../../../../components/feedback/Loader'
import ErrorMessage from '../../../../components/feedback/ErrorMessage'
import DataTable from '../../../../components/tables/DataTable'
import Pagination from '../../../../components/tables/Pagination'
import api from '../../../../api/axios'

function EnrollmentsPage() {
    const { t, i18n } = useTranslation('adminDashboard')
    const [search, setSearch] = useState('')
    const [status, setStatus] = useState('')
    const [dateFrom, setDateFrom] = useState('')
    const [dateTo, setDateTo] = useState('')
    const [page, setPage] = useState(1)
    const [rows, setRows] = useState([])
    const [meta, setMeta] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [refresh, setRefresh] = useState(0)
    const [detail, setDetail] = useState(null)
    const [detailLoading, setDetailLoading] = useState(false)
    const [detailError, setDetailError] = useState('')
    const [confirm, setConfirm] = useState(null)
    const [busy, setBusy] = useState(false)
    const [notice, setNotice] = useState('')
    const detailRequest = useRef(null)

    function errorKey(err) {
        if (err.response?.status === 401) return 'authRequired'
        if (err.response?.status === 409) return 'conflict'
        if (err.response?.status === 422) return 'validation'
        return 'failed'
    }

    useEffect(() => {
        const controller = new AbortController()
        const timer = setTimeout(async () => {
            try {
                const response = await api.get('/admin/enrollments', {
                    signal: controller.signal,
                    params: { search: search.trim() || undefined, status: status || undefined,
                        date_from: dateFrom || undefined, date_to: dateTo || undefined, page, per_page: 10 },
                })
                if (controller.signal.aborted) return
                const paginator = response.data.data
                if (!paginator || !Array.isArray(paginator.data)) throw new Error('Invalid response')
                setRows(paginator.data)
                setMeta(paginator)
            } catch (err) {
                if (controller.signal.aborted) return
                setRows([])
                setMeta(null)
                setError(errorKey(err))
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }, 300)
        return () => { clearTimeout(timer); controller.abort() }
    }, [search, status, dateFrom, dateTo, page, refresh])

    useEffect(() => () => detailRequest.current?.abort(), [])

    function changeFilter(setter, value) {
        setter(value)
        setPage(1)
        setLoading(true)
        setError('')
    }

    async function viewEnrollment(id) {
        detailRequest.current?.abort()
        const controller = new AbortController()
        detailRequest.current = controller
        setDetail({ id })
        setDetailLoading(true)
        setDetailError('')
        setNotice('')
        try {
            const response = await api.get(`/admin/enrollments/${id}`, { signal: controller.signal })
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
        setDetailLoading(false)
        setDetailError('')
    }

    async function updateStatus() {
        if (busy) return
        setBusy(true)
        setDetailError('')
        try {
            await api.patch(`/admin/enrollments/${confirm.id}/status`, { status: confirm.status })
            setConfirm(null)
            closeDetail()
            setNotice('updated')
            setLoading(true)
            setError('')
            setRefresh(value => value + 1)
        } catch (err) {
            setDetailError(errorKey(err))
        } finally { setBusy(false) }
    }

    function formatDate(value) {
        const date = new Date(value)
        return value && !Number.isNaN(date.getTime())
            ? new Intl.DateTimeFormat(i18n.resolvedLanguage || 'en', { dateStyle: 'medium' }).format(date) : '—'
    }

    const statusLabel = value => value ? t(`enrollments.${value}`, { defaultValue: value }) : '—'
    const columns = [
        { key: 'user', label: t('enrollments.student'), render: value => value?.name ?? '—' },
        { key: 'course', label: t('enrollments.course'), render: value => value?.title ?? '—' },
        { key: 'status', label: t('users.status'), render: statusLabel },
        { key: 'enrolled_at', label: t('enrollments.enrolledAt'), render: formatDate },
    ]
    const actions = row => <Button variant="ghost" size="icon" aria-label={t('enrollments.view')}
        onClick={() => viewEnrollment(row.id)} startIcon={<Eye size={18} />} />

    return <div className="space-y-6">
        <PageHeader title={t('enrollments.title')} />
        <div className="flex flex-wrap items-end gap-4">
            <div className="w-full max-w-sm"><SearchInput value={search} placeholder={t('enrollments.search')}
                onChange={event => changeFilter(setSearch, event.target.value)} /></div>
            <div className="w-full sm:w-48"><Select label={t('users.status')} value={status}
                onChange={event => changeFilter(setStatus, event.target.value)}
                options={[{ value: '', label: t('users.allStatuses') }, ...['active', 'completed'].map(value => ({ value, label: statusLabel(value) }))]} /></div>
            <Input type="date" label={t('enrollments.from')} value={dateFrom} onChange={event => changeFilter(setDateFrom, event.target.value)} />
            <Input type="date" label={t('enrollments.to')} min={dateFrom || undefined} value={dateTo} onChange={event => changeFilter(setDateTo, event.target.value)} />
        </div>
        {notice && <p role="status" className="text-success">{t(`enrollments.${notice}`)}</p>}
        <DataTable columns={columns} rows={rows} actions={actions} loading={loading} error={error ? t(`enrollments.${error}`) : undefined} />
        {meta && !loading && <Pagination meta={meta} onPageChange={next => { setPage(next); setLoading(true); setError('') }} />}
        <Modal open={!!detail && !confirm} onClose={closeDetail} title={t('enrollments.view')}>
            {detailLoading ? <Loader /> : detailError ? <ErrorMessage>{t(`enrollments.${detailError}`)}</ErrorMessage> : detail && <>
                <dl className="space-y-2">
                    {[
                        ['student', detail.user?.name], ['email', detail.user?.email], ['course', detail.course?.title],
                        ['instructor', detail.course?.instructor?.name], ['status', statusLabel(detail.status)],
                        ['enrolledAt', formatDate(detail.enrolled_at)], ['completedAt', formatDate(detail.completed_at)],
                    ].map(([key, value]) => <div key={key}><dt className="font-medium">{key === 'status' ? t('users.status') : t(`enrollments.${key}`)}</dt><dd>{value ?? '—'}</dd></div>)}
                    <div><dt className="font-medium">{t('enrollments.progress')}</dt><dd>
                        {Array.isArray(detail.progress) && detail.progress.length ? <ul className="list-inside list-disc">
                            {detail.progress.map(item => <li key={item.id}>{item.lesson?.title ?? '—'} · {t(item.is_completed ? 'completed' : 'incomplete', { ns: 'common' })}</li>)}
                        </ul> : t('empty', { ns: 'common' })}
                    </dd></div>
                </dl>
                {['active', 'completed'].includes(detail.status) && <Button className="mt-4" onClick={() => {
                    setDetailError(''); setConfirm({ id: detail.id, status: detail.status === 'active' ? 'completed' : 'active' })
                }}>{t('enrollments.changeStatus')}</Button>}
            </>}
        </Modal>
        <ConfirmDialog open={!!confirm} title={t('enrollments.changeStatus')} onClose={() => { if (!busy) { setConfirm(null); setDetailError('') } }}
            onConfirm={updateStatus} busy={busy}>
            <p>{t('enrollments.confirmStatus', { status: statusLabel(confirm?.status) })}</p>
            {detailError && <ErrorMessage>{t(`enrollments.${detailError}`)}</ErrorMessage>}
        </ConfirmDialog>
    </div>
}

export default EnrollmentsPage
