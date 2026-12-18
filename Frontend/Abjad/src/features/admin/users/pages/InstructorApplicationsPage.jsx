import ApplicationDocuments from '../components/ApplicationDocuments'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Eye, Check, X } from 'lucide-react'
import PageHeader from '../../../../components/common/PageHeader'
import SearchInput from '../../../../components/forms/SearchInput'
import Select from '../../../../components/forms/Select'
import Textarea from '../../../../components/forms/Textarea'
import Button from '../../../../components/common/Button'
import Modal from '../../../../components/common/Modal'
import ConfirmDialog from '../../../../components/feedback/ConfirmDialog'
import Loader from '../../../../components/feedback/Loader'
import ErrorMessage from '../../../../components/feedback/ErrorMessage'
import DataTable from '../../../../components/tables/DataTable'
import Pagination from '../../../../components/tables/Pagination'
import api from '../../../../api/axios'

function InstructorApplicationsPage() {
    const { t, i18n } = useTranslation('adminDashboard')
    const [search, setSearch] = useState('')
    const [status, setStatus] = useState('pending')
    const [page, setPage] = useState(1)
    const [rows, setRows] = useState([])
    const [meta, setMeta] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [refresh, setRefresh] = useState(0)
    const [dialog, setDialog] = useState(null)
    const [reason, setReason] = useState('')
    const [dialogError, setDialogError] = useState('')
    const [busy, setBusy] = useState(false)
    const [notice, setNotice] = useState('')
    const detailRequest = useRef(null)

    function errorKey(err) {
        if (err.response?.status === 401) return 'authRequired'
        if (err.response?.status === 409) return 'reviewed'
        return 'failed'
    }

    useEffect(() => {
        const controller = new AbortController()
        const timer = setTimeout(async () => {
            try {
                const response = await api.get('/admin/instructor-applications', {
                    signal: controller.signal,
                    params: { search: search.trim() || undefined, approval_status: status || undefined, page, per_page: 10 },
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
    }, [search, status, page, refresh])

    useEffect(() => () => detailRequest.current?.abort(), [])

    function changeFilter(setter, value) {
        setLoading(true)
        setError('')
        setter(value)
        setPage(1)
    }

    function closeDialog() {
        if (busy) return
        detailRequest.current?.abort()
        setDialog(null)
        setDialogError('')
        setReason('')
    }

    async function viewApplication(row) {
        detailRequest.current?.abort()
        const controller = new AbortController()
        detailRequest.current = controller
        setDialog({ mode: 'view', loading: true, applicant: row })
        setDialogError('')
        setNotice('')
        try {
            const response = await api.get(`/admin/instructor-applications/${row.id}`, { signal: controller.signal })
            if (!controller.signal.aborted) setDialog({ mode: 'view', applicant: row, application: response.data.data })
        } catch (err) {
            if (!controller.signal.aborted) {
                setDialog({ mode: 'view', applicant: row })
                setDialogError(errorKey(err))
            }
        }
    }

    function confirmDecision(mode, row) {
        setReason('')
        setDialogError('')
        setNotice('')
        setDialog({ mode, id: row.id })
    }

    async function decide() {
        if (busy) return
        if (dialog.mode === 'reject' && !reason.trim()) {
            setDialogError('reasonRequired')
            return
        }
        setBusy(true)
        setDialogError('')
        try {
            // Laravel declares separate approve and reject routes.
            if (dialog.mode === 'approve') await api.patch(`/admin/instructor-applications/${dialog.id}/approve`)
            else await api.patch(`/admin/instructor-applications/${dialog.id}/reject`, { rejection_reason: reason.trim() })
            setNotice(dialog.mode === 'approve' ? 'approved' : 'rejected')
            setDialog(null)
            setReason('')
            setLoading(true)
            setError('')
            if (rows.length === 1 && page > 1) setPage(page - 1)
            setRefresh(value => value + 1)
        } catch (err) {
            setDialogError(err.response?.status === 422 ? 'invalidReason' : errorKey(err))
        } finally { setBusy(false) }
    }

    function formatDate(value) {
        const date = new Date(value)
        return value && !Number.isNaN(date.getTime())
            ? new Intl.DateTimeFormat(i18n.resolvedLanguage || 'en', { dateStyle: 'medium' }).format(date) : '—'
    }

    const statuses = ['pending', 'approved', 'rejected'].map(value => ({ value, label: t(value, { ns: 'common' }) }))
    const columns = [
        { key: 'name', label: t('users.name') },
        { key: 'email', label: t('users.email') },
        ...['specialization', 'qualification'].map(key => ({ key, label: t(`instructors.fields.${key}`),
            render: (_, row) => row.application?.[key] ?? '—' })),
        { key: 'approval_status', label: t('instructors.approval'), render: (_, row) => row.application?.approval_status
            ? t(row.application.approval_status, { ns: 'common', defaultValue: row.application.approval_status }) : '—' },
        { key: 'submitted_at', label: t('applications.submitted'), render: (_, row) => formatDate(row.application?.submitted_at) },
    ]
    const actions = row => <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" aria-label={t('applications.view')} onClick={() => viewApplication(row)} startIcon={<Eye size={18} />} />
    </div>

    return <div className="space-y-6">
        <PageHeader title={t('applications.title')} />
        <div className="flex flex-wrap items-center gap-4">
            <div className="w-full max-w-sm"><SearchInput value={search} placeholder={t('applications.search')}
                onChange={event => changeFilter(setSearch, event.target.value)} /></div>
            <div className="w-full sm:w-48"><Select label={t('instructors.approval')} value={status}
                onChange={event => changeFilter(setStatus, event.target.value)}
                options={[{ value: '', label: t('users.allStatuses') }, ...statuses]} /></div>
        </div>
        {notice && <p role="status" className="text-success">{t(`applications.${notice}`)}</p>}
        <DataTable columns={columns} rows={rows} actions={actions} loading={loading} error={error ? t(`applications.${error}`) : undefined} />
        {meta && !loading && <Pagination meta={meta} onPageChange={next => { setPage(next); setLoading(true); setError('') }} />}
        <Modal open={dialog?.mode === 'view'} onClose={closeDialog} title={t('applications.view')}>
            {dialog?.loading ? <Loader /> : dialogError ? <ErrorMessage>{t(`applications.${dialogError}`)}</ErrorMessage> : dialog?.application && <>
                <dl className="space-y-2">
                    {['name', 'email', 'phone', 'nationality'].map(key => <div key={key}>
                        <dt className="font-medium">{t(`instructors.fields.${key}`)}</dt><dd>{dialog.applicant[key] || '—'}</dd>
                    </div>)}
                    {['specialization', 'qualification', 'experience_years'].map(key => <div key={key}>
                        <dt className="font-medium">{t(`instructors.fields.${key}`)}</dt><dd>{dialog.application[key] ?? '—'}</dd>
                    </div>)}
                    <div><dt className="font-medium">{t('instructors.approval')}</dt>
                        <dd>{t(dialog.application.approval_status, { ns: 'common', defaultValue: dialog.application.approval_status })}</dd></div>
                    <div><dt className="font-medium">{t('applications.submitted')}</dt><dd>{formatDate(dialog.application.submitted_at)}</dd></div>
                </dl>
                <ApplicationDocuments instructorId={dialog.applicant.id} application={dialog.application} />
                {dialog.application.approval_status === 'pending' && <div className="mt-4 flex flex-wrap gap-3">
                    <Button startIcon={<Check size={18} />} onClick={() => confirmDecision('approve', dialog.applicant)}>{t('applications.approve')}</Button>
                    <Button variant="danger" startIcon={<X size={18} />} onClick={() => confirmDecision('reject', dialog.applicant)}>{t('applications.reject')}</Button>
                </div>}
            </>}
        </Modal>
        <ConfirmDialog open={dialog?.mode === 'approve'} title={t('applications.approve')} onClose={closeDialog}
            onConfirm={decide} busy={busy} confirmLabel={t('applications.approve')}>
            <p>{t('applications.confirmApprove')}</p>
            {dialogError && <ErrorMessage>{t(`applications.${dialogError}`)}</ErrorMessage>}
        </ConfirmDialog>
        <Modal open={dialog?.mode === 'reject'} onClose={closeDialog} title={t('applications.reject')}>
            <form className="space-y-4" onSubmit={event => { event.preventDefault(); decide() }}>
                <Textarea label={t('applications.reason')} required maxLength={2000} value={reason} disabled={busy}
                    onChange={event => setReason(event.target.value)} />
                <p>{t('applications.confirmReject')}</p>
                {dialogError && <ErrorMessage>{t(`applications.${dialogError}`)}</ErrorMessage>}
                <Button type="submit" variant="danger" loading={busy}>{t('applications.reject')}</Button>
            </form>
        </Modal>
    </div>
}

export default InstructorApplicationsPage
