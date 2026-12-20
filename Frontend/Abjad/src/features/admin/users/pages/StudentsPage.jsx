import downloadStudentRoster from '../../../../utils/downloadStudentRoster'
import { useSearchParams } from 'react-router-dom'
import FilterSummary from '../../../../components/tables/FilterSummary'
import formatDate from '../../../../utils/formatDate'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Eye, Pencil, Trash2 } from 'lucide-react'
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

const emptyForm = { name: '', email: '', password: '', password_confirmation: '', level_id: '', status: 'active', phone: '', nationality: '', native_language: '', image: '' }

function StudentsPage() {
    const { t } = useTranslation('adminDashboard')
    const [query, setQuery] = useSearchParams()
    const search = query.get('search') || ''
    const status = query.get('status') || ''
    const page = Math.max(1, Number.parseInt(query.get('page'), 10) || 1)
    const activeFilters = [search, status].some(Boolean)
    const [students, setStudents] = useState([])
    const [meta, setMeta] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [refresh, setRefresh] = useState(0)
    const [dialog, setDialog] = useState(null)
    const [form, setForm] = useState(emptyForm)
    const [fieldErrors, setFieldErrors] = useState({})
    const [dialogError, setDialogError] = useState('')
    const [busy, setBusy] = useState(false)
    const [selection, setSelection] = useState({ scope: '', ids: [] })
    const listHeading = useRef(null)
    const [notice, setNotice] = useState('')
    const [levels, setLevels] = useState([])
    const [levelsLoading, setLevelsLoading] = useState(false)
    const [levelsError, setLevelsError] = useState(false)
    const detailRequest = useRef(null)
    const needsLevels = dialog?.mode === 'create' || dialog?.mode === 'edit'

    const statusOptions = [
        { value: 'active', label: t('users.statuses.active') },
        { value: 'suspended', label: t('users.statuses.suspended') },
    ]

    function errorKey(err) {
        if (err.response?.status === 401) return 'authRequired'
        if (err.response?.status === 409) return 'conflict'
        return 'failed'
    }

    useEffect(() => {
        const controller = new AbortController()
        const timer = setTimeout(async () => {
            setLoading(true)
            setError('')
            try {
                const response = await api.get('/admin/students', {
                    signal: controller.signal,
                    params: { search: search.trim() || undefined, status: status || undefined, page, per_page: 10 },
                })
                if (controller.signal.aborted) return
                const paginator = response.data.data
                if (!paginator || !Array.isArray(paginator.data)) throw new Error('Invalid response')
                setStudents(paginator.data)
                setMeta(paginator)
            } catch (err) {
                if (controller.signal.aborted) return
                setError(errorKey(err))
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }, 300)
        return () => { clearTimeout(timer); controller.abort() }
    }, [search, status, page, refresh])

    useEffect(() => () => detailRequest.current?.abort(), [])

    useEffect(() => {
        if (!needsLevels) return
        const controller = new AbortController()
        async function fetchLevels() {
            try {
                const records = []
                let lastPage = 1
                for (let page = 1; page <= lastPage; page++) {
                    const response = await api.get('/admin/levels', {
                        signal: controller.signal, params: { page, per_page: 100 },
                    })
                    const paginator = response.data.data
                    if (!paginator || !Array.isArray(paginator.data)) throw new Error('Invalid response')
                    records.push(...paginator.data)
                    lastPage = paginator.last_page
                }
                if (!controller.signal.aborted) setLevels(records)
            } catch {
                if (!controller.signal.aborted) setLevelsError(true)
            } finally {
                if (!controller.signal.aborted) setLevelsLoading(false)
            }
        }
        fetchLevels()
        return () => controller.abort()
    }, [needsLevels])

    function prepareLevels() {
        setLevels([])
        setLevelsError(false)
        setLevelsLoading(true)
    }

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
        setForm(emptyForm)
    }

    function openCreate() {
        prepareLevels()
        setNotice('')
        setDialogError('')
        setFieldErrors({})
        setForm(emptyForm)
        setDialog({ mode: 'create' })
    }

    async function openStudent(mode, student) {
        if (mode === 'edit') prepareLevels()
        detailRequest.current?.abort()
        const controller = new AbortController()
        detailRequest.current = controller
        setNotice('')
        setDialogError('')
        setFieldErrors({})
        setDialog({ mode, id: student.id, loading: true })
        try {
            const response = await api.get(`/admin/students/${student.id}`, { signal: controller.signal })
            if (controller.signal.aborted) return
            const detail = response.data.data
            setForm({ ...emptyForm, name: detail.name ?? '', email: detail.email ?? '',
                level_id: detail.level_id ?? '', status: detail.status ?? 'active', phone: detail.phone ?? '',
                nationality: detail.nationality ?? '', native_language: detail.native_language ?? '', image: detail.image ?? '' })
            setDialog({ mode, id: student.id, student: detail })
        } catch (err) {
            if (!controller.signal.aborted) {
                setDialog({ mode, id: student.id })
                setDialogError(errorKey(err))
            }
        }
    }

    async function saveStudent(event) {
        event.preventDefault()
        if (busy) return
        const errors = {}
        const creating = dialog.mode === 'create'
        if (!form.name.trim()) errors.name = t('students.required')
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = t('students.emailInvalid')
        if (!Number.isInteger(Number(form.level_id)) || Number(form.level_id) < 1) errors.level_id = t('students.levelRequired')
        if ((creating || form.password) && form.password.length < 8) errors.password = t('students.passwordLength')
        if ((creating || form.password) && form.password !== form.password_confirmation) errors.password_confirmation = t('students.passwordMismatch')
        setFieldErrors(errors)
        setDialogError('')
        if (Object.keys(errors).length) return
        const payload = { ...form, name: form.name.trim(), email: form.email.trim(), level_id: Number(form.level_id) }
        if (!creating && !form.password) {
            delete payload.password
            delete payload.password_confirmation
        }
        setBusy(true)
        try {
            if (creating) await api.post('/admin/students', payload)
            else await api.patch(`/admin/students/${dialog.id}`, payload)
            setNotice(creating ? 'created' : 'updated')
            setDialog(null)
            setForm(emptyForm)
            reload()
        } catch (err) {
            if (err.response?.status === 422) {
                const fields = err.response.data.errors || {}
                setFieldErrors(Object.fromEntries(Object.entries(fields).map(([key, messages]) => [key, Array.isArray(messages) ? messages[0] : messages])))
                setDialogError('validation')
            } else setDialogError(errorKey(err))
        } finally { setBusy(false) }
    }

    async function deleteStudent() {
        if (busy) return
        setBusy(true)
        setDialogError('')
        try {
            await api.delete(`/admin/students/${dialog.id}`)
            setDialog(null)
            setNotice('deleted')
            requestAnimationFrame(() => listHeading.current?.focus())
            if (students.length === 1 && page > 1) setPage(page - 1)
            reload()
        } catch (err) { setDialogError(errorKey(err)) }
        finally { setBusy(false) }
    }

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

    function clearFilters() {
        setLoading(true)
        setError('')
        setQuery({})
    }

    const displayDate = value => value && Number.isFinite(Date.parse(value)) ? formatDate(value, { dateStyle: 'medium' }) : '—'

    const columns = [
        { key: 'name', rowHeader: true, label: t('users.name') },
        { key: 'email', type: 'reference', label: t('users.email') },
        { key: 'status', mobile: true, label: t('users.status'), render: value => t(`users.statuses.${value}`, { defaultValue: value }) },
        { key: 'created_at', label: t('users.joined'), type: 'date', render: displayDate },
    ]

    const actions = student => <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" aria-label={t('students.view') + ' · ' + student.name} onClick={() => openStudent('view', student)} startIcon={<Eye size={18} />} />
        <Button variant="ghost" size="icon" aria-label={t('students.edit') + ' · ' + student.name} onClick={() => openStudent('edit', student)} startIcon={<Pencil size={18} />} />
        <Button variant="ghost" size="icon" aria-label={t('students.delete') + ' · ' + student.name} onClick={() => {
            setNotice(''); setDialogError(''); setDialog({ mode: 'delete', id: student.id, name: student.name })
        }} startIcon={<Trash2 size={18} />} />
    </div>

    const fields = ['name', 'email', 'password', 'password_confirmation', 'phone', 'nationality', 'native_language', 'image']
    const required = ['name', 'email']

    return <div className="space-y-6">
        <div ref={listHeading} tabIndex={-1}><PageHeader title={t('students.title')} /></div>
        <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
                <div className="w-full max-w-sm"><SearchInput value={search} placeholder={t('students.search')}
                    onChange={event => changeFilter('search', event.target.value)} /></div>
                <div className="w-full sm:w-48"><Select label={t('users.status')} value={status}
                    onChange={event => changeFilter('status', event.target.value)}
                    options={[{ value: '', label: t('users.allStatuses') }, ...statusOptions]} /></div>
            </div>
            <Button startIcon={<Plus size={18} />} onClick={openCreate}>{t('students.add')}</Button>
        </div>
        {notice && <p role="status" className="text-success">{t(`students.${notice}`)}</p>}
        <FilterSummary total={loading || error ? undefined : meta?.total} active={activeFilters} onClear={clearFilters} />
        <DataTable mobileCards label={t('students.title')} onRetry={reload}
            selection={{ ids: selection.scope === query.toString() ? selection.ids : [],
                toggle: id => setSelection(previous => {
                    const scope = query.toString()
                    const ids = previous.scope === scope ? previous.ids : []
                    return { scope, ids: ids.includes(id) ? ids.filter(value => value !== id) : [...ids, id] }
                }),
                togglePage: (ids, all) => setSelection({ scope: query.toString(), ids: all ? [] : ids }),
                download: rows => downloadStudentRoster(rows, ['ID', t('users.name')]),
            }} empty={<FilterSummary active={activeFilters} onClear={clearFilters} empty />} columns={columns} rows={students} actions={actions} loading={loading}
            error={error ? t(`students.${error}`) : undefined} />
        {meta && !loading && <Pagination meta={meta} onPageChange={next => { setPage(next); reload() }} />}

        <Modal open={!!dialog && dialog.mode !== 'delete'} onClose={closeDialog}
            title={t(`students.${dialog?.mode || 'view'}`)}>
            {dialog?.loading ? <Loader /> : <>
                {dialogError && <ErrorMessage>{t(`students.${dialogError}`)}</ErrorMessage>}
                {dialog?.mode === 'view' && dialog.student && <dl className="space-y-2">
                    {['name', 'email', 'status', 'level_id', 'phone', 'nationality', 'native_language', 'image'].map(key => <div key={key}>
                        <dt className="font-medium">{t(`students.fields.${key}`)}</dt>
                        <dd>{key === 'status' ? t(`users.statuses.${dialog.student[key]}`, { defaultValue: dialog.student[key] })
                            : key === 'level_id' ? dialog.student.level?.name ?? dialog.student[key] : dialog.student[key] || '—'}</dd>
                    </div>)}
                </dl>}
                {(dialog?.mode === 'create' || (dialog?.mode === 'edit' && dialog.student)) && <form noValidate onSubmit={saveStudent} className="space-y-4">
                    {fields.map(key => <Input key={key} label={t(`students.fields.${key}`)}
                        type={key === 'password' || key === 'password_confirmation' ? 'password' : key === 'email' ? 'email' : 'text'}
                        value={form[key]} disabled={busy}
                        required={required.includes(key) || (dialog.mode === 'create' && key.startsWith('password'))}
                        error={fieldErrors[key]} onChange={event => setForm({ ...form, [key]: event.target.value })} />)}
                    <Select label={t('students.fields.level_id')} required value={form.level_id}
                        disabled={busy || levelsLoading || levelsError || !levels.length}
                        error={fieldErrors.level_id} onChange={event => setForm({ ...form, level_id: event.target.value })}
                        options={[{ value: '', label: t('students.selectLevel') },
                            ...levels.map(level => ({ value: String(level.id), label: level.name }))]} />
                    {levelsLoading && <Loader />}
                    {levelsError && <ErrorMessage>{t('students.levelsError')}</ErrorMessage>}
                    {!levelsLoading && !levelsError && !levels.length && <p>{t('students.noLevels')}</p>}
                    <Select label={t('users.status')} value={form.status} options={statusOptions} disabled={busy}
                        error={fieldErrors.status} onChange={event => setForm({ ...form, status: event.target.value })} />
                    <Button type="submit" loading={busy} disabled={levelsLoading || levelsError || !levels.length}>{t('save', { ns: 'common' })}</Button>
                </form>}
            </>}
        </Modal>
        <ConfirmDialog open={dialog?.mode === 'delete'} title={t('students.delete')} onClose={closeDialog}
            onConfirm={deleteStudent} busy={busy} confirmLabel={t('remove', { ns: 'common' })} verifyText={dialog?.id}>
            <p>{t('common:ux.deleteStudent', { name: dialog?.name })}</p>
            {dialogError && <ErrorMessage>{t(`students.${dialogError}`)}</ErrorMessage>}
        </ConfirmDialog>
    </div>
}

export default StudentsPage
