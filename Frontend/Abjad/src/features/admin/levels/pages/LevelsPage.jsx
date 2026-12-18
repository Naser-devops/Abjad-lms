import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import PageHeader from '../../../../components/common/PageHeader'
import SearchInput from '../../../../components/forms/SearchInput'
import Input from '../../../../components/forms/Input'
import Button from '../../../../components/common/Button'
import Modal from '../../../../components/common/Modal'
import ConfirmDialog from '../../../../components/feedback/ConfirmDialog'
import ErrorMessage from '../../../../components/feedback/ErrorMessage'
import DataTable from '../../../../components/tables/DataTable'
import Pagination from '../../../../components/tables/Pagination'
import api from '../../../../api/axios'

const placementLevels = ['Beginner', 'Intermediate', 'Advanced']

function LevelsPage() {
    const { t } = useTranslation('adminDashboard')
    const [search, setSearch] = useState('')
    const [page, setPage] = useState(1)
    const [levels, setLevels] = useState([])
    const [meta, setMeta] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [refresh, setRefresh] = useState(0)
    const [dialog, setDialog] = useState(null)
    const [form, setForm] = useState({ name: '', sort_order: '' })
    const [fieldErrors, setFieldErrors] = useState({})
    const [dialogError, setDialogError] = useState('')
    const [busy, setBusy] = useState(false)
    const [notice, setNotice] = useState('')

    function errorKey(err) {
        if (err.response?.status === 401) return 'authRequired'
        if (err.response?.status === 409) return 'conflict'
        return 'failed'
    }

    useEffect(() => {
        const controller = new AbortController()
        const timer = setTimeout(async () => {
            try {
                const response = await api.get('/admin/levels', {
                    signal: controller.signal, params: { search: search.trim() || undefined, page, per_page: 10 },
                })
                if (controller.signal.aborted) return
                const paginator = response.data.data
                if (!paginator || !Array.isArray(paginator.data)) throw new Error('Invalid response')
                setLevels(paginator.data)
                setMeta(paginator)
            } catch (err) {
                if (controller.signal.aborted) return
                setLevels([])
                setMeta(null)
                setError(errorKey(err))
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }, 300)
        return () => { clearTimeout(timer); controller.abort() }
    }, [search, page, refresh])

    function reload() {
        setLoading(true)
        setError('')
        setRefresh(value => value + 1)
    }

    function openDialog(mode, level) {
        setDialog({ mode, id: level?.id, fixedName: placementLevels.includes(level?.name) })
        setForm({ name: level?.name ?? '', sort_order: level?.sort_order ?? '' })
        setFieldErrors({})
        setDialogError('')
        setNotice('')
    }

    function closeDialog() {
        if (!busy) setDialog(null)
    }

    async function saveLevel(event) {
        event.preventDefault()
        if (busy) return
        const errors = {}
        if (!form.name.trim()) errors.name = t('levels.required')
        else if (form.name.trim().length > 100) errors.name = t('levels.nameLength')
        if (form.sort_order === '' || !Number.isInteger(Number(form.sort_order)) || Number(form.sort_order) < 0) {
            errors.sort_order = t('levels.orderInvalid')
        }
        setFieldErrors(errors)
        setDialogError('')
        if (Object.keys(errors).length) return
        setBusy(true)
        try {
            const payload = { name: form.name.trim(), sort_order: Number(form.sort_order) }
            if (dialog.mode === 'create') await api.post('/admin/levels', payload)
            else await api.patch(`/admin/levels/${dialog.id}`, payload)
            setNotice(dialog.mode === 'create' ? 'created' : 'updated')
            setDialog(null)
            reload()
        } catch (err) {
            if (err.response?.status === 422) {
                setFieldErrors(Object.fromEntries(Object.entries(err.response.data.errors || {})
                    .map(([key, messages]) => [key, Array.isArray(messages) ? messages[0] : messages])))
                setDialogError('validation')
            } else setDialogError(errorKey(err))
        } finally { setBusy(false) }
    }

    async function deleteLevel() {
        if (busy) return
        setBusy(true)
        setDialogError('')
        try {
            await api.delete(`/admin/levels/${dialog.id}`)
            setDialog(null)
            setNotice('deleted')
            if (levels.length === 1 && page > 1) setPage(page - 1)
            reload()
        } catch (err) { setDialogError(errorKey(err)) }
        finally { setBusy(false) }
    }

    const columns = [
        { key: 'name', label: t('users.name') },
        { key: 'sort_order', label: t('levels.order') },
    ]
    const actions = level => <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" aria-label={t('levels.edit')} onClick={() => openDialog('edit', level)} startIcon={<Pencil size={18} />} />
        <Button variant="ghost" size="icon" aria-label={t('levels.delete')} disabled={placementLevels.includes(level.name)} onClick={() => openDialog('delete', level)} startIcon={<Trash2 size={18} />} />
    </div>

    return <div className="space-y-6">
        <PageHeader title={t('levels.title')} />
        <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="w-full max-w-sm"><SearchInput value={search} placeholder={t('levels.search')}
                onChange={event => { setSearch(event.target.value); setPage(1); setLoading(true); setError('') }} /></div>
            <Button startIcon={<Plus size={18} />} onClick={() => openDialog('create')}>{t('levels.create')}</Button>
        </div>
        {notice && <p role="status" className="text-success">{t(`levels.${notice}`)}</p>}
        <DataTable columns={columns} rows={levels} actions={actions} loading={loading} error={error ? t(`levels.${error}`) : undefined} />
        {meta && !loading && <Pagination meta={meta} onPageChange={next => { setPage(next); reload() }} />}
        <Modal open={dialog?.mode === 'create' || dialog?.mode === 'edit'} onClose={closeDialog}
            title={t(`levels.${dialog?.mode === 'edit' ? 'edit' : 'create'}`)}>
            <form noValidate onSubmit={saveLevel} className="space-y-4">
                <Input label={t('users.name')} required maxLength={100} value={form.name} disabled={busy || dialog?.fixedName}
                    hint={dialog?.fixedName ? t('levels.fixedName') : undefined}
                    error={fieldErrors.name} onChange={event => setForm({ ...form, name: event.target.value })} />
                <Input label={t('levels.order')} required type="number" min={0} step={1} value={form.sort_order} disabled={busy}
                    error={fieldErrors.sort_order} onChange={event => setForm({ ...form, sort_order: event.target.value })} />
                {dialogError && <ErrorMessage>{t(`levels.${dialogError}`)}</ErrorMessage>}
                <Button type="submit" loading={busy}>{t('save', { ns: 'common' })}</Button>
            </form>
        </Modal>
        <ConfirmDialog open={dialog?.mode === 'delete'} title={t('levels.delete')} onClose={closeDialog}
            onConfirm={deleteLevel} busy={busy} confirmLabel={t('remove', { ns: 'common' })}>
            <p>{t('levels.confirmDelete')}</p>
            {dialogError && <ErrorMessage>{t(`levels.${dialogError}`)}</ErrorMessage>}
        </ConfirmDialog>
    </div>
}

export default LevelsPage
