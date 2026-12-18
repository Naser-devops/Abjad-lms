import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Eye, Pencil, Trash2 } from 'lucide-react'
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

const profileFields = ['name', 'email', 'phone', 'nationality', 'bio', 'specialization', 'qualification', 'experience_years']
const professionalFields = ['specialization', 'qualification', 'experience_years']

function InstructorsPage() {
    const { t } = useTranslation('adminDashboard')
    const [search, setSearch] = useState('')
    const [status, setStatus] = useState('')
    const [page, setPage] = useState(1)
    const [rows, setRows] = useState([])
    const [meta, setMeta] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [refresh, setRefresh] = useState(0)
    const [dialog, setDialog] = useState(null)
    const [form, setForm] = useState({})
    const [fieldErrors, setFieldErrors] = useState({})
    const [dialogError, setDialogError] = useState('')
    const [busy, setBusy] = useState(false)
    const [notice, setNotice] = useState('')
    const detailRequest = useRef(null)

    function errorKey(err) {
        if (err.response?.status === 401) return 'authRequired'
        if (err.response?.status === 409) return 'conflict'
        return 'failed'
    }

    useEffect(() => {
        const controller = new AbortController()
        const timer = setTimeout(async () => {
            try {
                const response = await api.get('/admin/instructors', {
                    signal: controller.signal,
                    params: { search: search.trim() || undefined, status: status || undefined,
                        approval_status: 'approved', page, per_page: 10 },
                })
                if (controller.signal.aborted) return
                const paginator = response.data.data
                if (!paginator || !Array.isArray(paginator.data)) throw new Error('Invalid response')
                setRows(paginator.data.filter(item => item.application?.approval_status === 'approved'))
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

    function reload() {
        setLoading(true)
        setError('')
        setRefresh(value => value + 1)
    }

    function closeDialog() {
        if (busy) return
        detailRequest.current?.abort()
        setDialog(null)
        setDialogError('')
        setFieldErrors({})
        setForm({})
    }

    async function openProfile(mode, instructor) {
        detailRequest.current?.abort()
        const controller = new AbortController()
        detailRequest.current = controller
        setDialog({ mode, id: instructor.id, loading: true })
        setDialogError('')
        setFieldErrors({})
        setNotice('')
        try {
            const response = await api.get(`/admin/instructors/${instructor.id}`, { signal: controller.signal })
            if (controller.signal.aborted) return
            const detail = response.data.data
            if (detail.application?.approval_status !== 'approved') {
                setDialog({ mode, id: instructor.id })
                setDialogError('notApproved')
                return
            }
            setForm(Object.fromEntries(profileFields.map(key => [key,
                (professionalFields.includes(key) ? detail.application?.[key] : detail[key]) ?? ''])))
            setForm(previous => ({ ...previous, status: detail.status }))
            setDialog({ mode, id: instructor.id, detail })
        } catch (err) {
            if (!controller.signal.aborted) {
                setDialog({ mode, id: instructor.id })
                setDialogError(errorKey(err))
            }
        }
    }

    async function saveProfile(event) {
        event.preventDefault()
        if (busy) return
        const errors = {}
        for (const key of ['name', 'email', 'phone', 'specialization', 'qualification']) {
            if (!String(form[key] ?? '').trim()) errors[key] = t('instructors.required')
        }
        if (form.experience_years !== '' && (!Number.isInteger(Number(form.experience_years)) || Number(form.experience_years) < 0)) {
            errors.experience_years = t('instructors.experienceInvalid')
        }
        setFieldErrors(errors)
        if (Object.keys(errors).length) return
        const payload = { ...form }
        if (payload.experience_years === '') delete payload.experience_years
        else payload.experience_years = Number(payload.experience_years)
        setBusy(true)
        setDialogError('')
        try {
            await api.patch(`/admin/instructors/${dialog.id}`, payload)
            setDialog(null)
            setForm({})
            setNotice('updated')
            reload()
        } catch (err) {
            if (err.response?.status === 422) {
                setFieldErrors(Object.fromEntries(Object.entries(err.response.data.errors || {})
                    .map(([key, messages]) => [key, Array.isArray(messages) ? messages[0] : messages])))
                setDialogError('validation')
            } else setDialogError(errorKey(err))
        } finally { setBusy(false) }
    }

    async function deleteProfile() {
        if (busy) return
        setBusy(true)
        setDialogError('')
        try {
            await api.delete(`/admin/instructors/${dialog.id}`)
            setDialog(null)
            setNotice('deleted')
            if (rows.length === 1 && page > 1) setPage(page - 1)
            reload()
        } catch (err) { setDialogError(errorKey(err)) }
        finally { setBusy(false) }
    }

    function changeFilter(setter, value) {
        setLoading(true)
        setError('')
        setter(value)
        setPage(1)
    }

    function fieldValue(row, key) {
        return professionalFields.includes(key) ? row.application?.[key] : row[key]
    }

    const columns = [...profileFields.slice(0, 2), ...professionalFields].map(key => ({
        key, label: t(`instructors.fields.${key}`), render: (_, row) => fieldValue(row, key) ?? '—',
    })).concat([
        { key: 'status', label: t('users.status'), render: value => t(`users.statuses.${value}`, { defaultValue: value }) },
        { key: 'approval_status', label: t('instructors.approval'), render: (_, row) => t('status.approved', { defaultValue: row.application?.approval_status }) },
    ])

    const actions = row => <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" aria-label={t('instructors.view')} onClick={() => openProfile('view', row)} startIcon={<Eye size={18} />} />
        <Button variant="ghost" size="icon" aria-label={t('instructors.edit')} onClick={() => openProfile('edit', row)} startIcon={<Pencil size={18} />} />
        <Button variant="ghost" size="icon" aria-label={t('instructors.delete')} onClick={() => {
            setDialogError(''); setNotice(''); setDialog({ mode: 'delete', id: row.id })
        }} startIcon={<Trash2 size={18} />} />
    </div>
    const statusOptions = ['active', 'suspended'].map(value => ({ value, label: t(`users.statuses.${value}`) }))

    return <div className="space-y-6">
        <PageHeader title={t('instructors.title')} />
        <div className="flex flex-wrap items-center gap-4">
            <div className="w-full max-w-sm"><SearchInput value={search} placeholder={t('instructors.search')}
                onChange={event => changeFilter(setSearch, event.target.value)} /></div>
            <div className="w-full sm:w-48"><Select label={t('users.status')} value={status}
                onChange={event => changeFilter(setStatus, event.target.value)}
                options={[{ value: '', label: t('users.allStatuses') }, ...statusOptions]} /></div>
        </div>
        {notice && <p role="status" className="text-success">{t(`instructors.${notice}`)}</p>}
        <DataTable columns={columns} rows={rows} actions={actions} loading={loading} error={error ? t(`instructors.${error}`) : undefined} />
        {meta && !loading && <Pagination meta={meta} onPageChange={next => { setPage(next); reload() }} />}
        <Modal open={!!dialog && dialog.mode !== 'delete'} onClose={closeDialog} title={t(`instructors.${dialog?.mode || 'view'}`)}>
            {dialog?.loading ? <Loader /> : <>
                {dialogError && <ErrorMessage>{t(`instructors.${dialogError}`)}</ErrorMessage>}
                {dialog?.mode === 'view' && dialog.detail && <dl className="space-y-2">
                    {[...profileFields, 'status', 'cv', 'certificates'].map(key => {
                        const value = ['cv', 'certificates'].includes(key) ? dialog.detail.application?.[key] : fieldValue(dialog.detail, key)
                        return <div key={key}><dt className="font-medium">{key === 'status' ? t('users.status') : t(`instructors.fields.${key}`)}</dt>
                            <dd className="break-all">{key === 'status' ? t(`users.statuses.${value}`, { defaultValue: value })
                                : Array.isArray(value) ? value.join(', ') || '—' : value ?? '—'}</dd></div>
                    })}
                </dl>}
                {dialog?.mode === 'edit' && dialog.detail && <form onSubmit={saveProfile} className="space-y-4">
                    {profileFields.map(key => <Input key={key} label={t(`instructors.fields.${key}`)}
                        type={key === 'email' ? 'email' : key === 'experience_years' ? 'number' : 'text'}
                        min={key === 'experience_years' ? 0 : undefined} value={form[key] ?? ''} disabled={busy}
                        error={fieldErrors[key]} onChange={event => setForm({ ...form, [key]: event.target.value })} />)}
                    <Select label={t('users.status')} value={form.status} options={statusOptions} disabled={busy}
                        error={fieldErrors.status} onChange={event => setForm({ ...form, status: event.target.value })} />
                    <Button type="submit" loading={busy}>{t('save', { ns: 'common' })}</Button>
                </form>}
            </>}
        </Modal>
        <ConfirmDialog open={dialog?.mode === 'delete'} title={t('instructors.delete')} onClose={closeDialog}
            onConfirm={deleteProfile} busy={busy} confirmLabel={t('remove', { ns: 'common' })}>
            <p>{t('instructors.confirmDelete')}</p>
            {dialogError && <ErrorMessage>{t(`instructors.${dialogError}`)}</ErrorMessage>}
        </ConfirmDialog>
    </div>
}

export default InstructorsPage
