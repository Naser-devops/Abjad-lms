import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import PageHeader from '../../../../components/common/PageHeader'
import SearchInput from '../../../../components/forms/SearchInput'
import Input from '../../../../components/forms/Input'
import Select from '../../../../components/forms/Select'
import Textarea from '../../../../components/forms/Textarea'
import Button from '../../../../components/common/Button'
import Modal from '../../../../components/common/Modal'
import ConfirmDialog from '../../../../components/feedback/ConfirmDialog'
import ErrorMessage from '../../../../components/feedback/ErrorMessage'
import DataTable from '../../../../components/tables/DataTable'
import Pagination from '../../../../components/tables/Pagination'
import formatDate from '../../../../utils/formatDate'
import api, { getCsrfCookie } from '../../../../api/axios'

const emptyForm = { name: '', description: '', billing_cycle: 'monthly', price: '', currency: 'USD', is_active: true }

function PlansPage() {
    const { t } = useTranslation('adminDashboard')
    const [search, setSearch] = useState('')
    const [cycle, setCycle] = useState('')
    const [page, setPage] = useState(1)
    const [plans, setPlans] = useState([])
    const [meta, setMeta] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [refresh, setRefresh] = useState(0)
    const [dialog, setDialog] = useState(null)
    const [form, setForm] = useState(emptyForm)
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
                const response = await api.get('/admin/plans', { signal: controller.signal,
                    params: { search: search.trim() || undefined, billing_cycle: cycle || undefined, page, per_page: 10 } })
                if (controller.signal.aborted) return
                const paginator = response.data.data
                if (!paginator || !Array.isArray(paginator.data)) throw new Error('Invalid response')
                setPlans(paginator.data)
                setMeta(paginator)
            } catch (err) {
                if (controller.signal.aborted) return
                setPlans([])
                setMeta(null)
                setError(errorKey(err))
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }, 300)
        return () => { clearTimeout(timer); controller.abort() }
    }, [search, cycle, page, refresh])

    function reload() {
        setLoading(true)
        setError('')
        setRefresh(value => value + 1)
    }

    function changeFilter(setter, value) {
        setter(value)
        setPage(1)
        setLoading(true)
        setError('')
    }

    function openDialog(mode, plan) {
        setDialog({ mode, id: plan?.id })
        setForm(plan ? { name: plan.name, description: plan.description ?? '', billing_cycle: plan.billing_cycle,
            price: plan.price, currency: plan.currency, is_active: plan.is_active } : emptyForm)
        setFieldErrors({})
        setDialogError('')
        setNotice('')
    }

    function closeDialog() {
        if (!busy) setDialog(null)
    }

    async function savePlan(event) {
        event.preventDefault()
        if (busy) return
        const errors = {}
        if (!form.name.trim() || form.name.trim().length > 100) errors.name = t('plans.nameInvalid')
        if (!['monthly', 'yearly'].includes(form.billing_cycle)) errors.billing_cycle = t('plans.required')
        if (form.price === '' || !Number.isFinite(Number(form.price)) || Number(form.price) < 0) errors.price = t('plans.priceInvalid')
        if (form.currency.trim().length !== 3) errors.currency = t('plans.currencyInvalid')
        setFieldErrors(errors)
        setDialogError('')
        if (Object.keys(errors).length) return
        setBusy(true)
        try {
            const payload = { ...form, name: form.name.trim(), price: Number(form.price), currency: form.currency.trim() }
            if (dialog.mode === 'create') await api.post('/admin/plans', payload)
            else await api.patch(`/admin/plans/${dialog.id}`, payload)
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

    async function deletePlan() {
        if (busy) return
        setBusy(true)
        setDialogError('')
        try {
            await api.delete(`/admin/plans/${dialog.id}`)
            setDialog(null)
            setNotice('deleted')
            if (plans.length === 1 && page > 1) setPage(page - 1)
            reload()
        } catch (err) { setDialogError(errorKey(err)) }
        finally { setBusy(false) }
    }

    const cycles = ['monthly', 'yearly'].map(value => ({ value, label: t(`plans.${value}`) }))
    const columns = [
        { key: 'name', label: t('users.name') },
        { key: 'description', label: t('plans.description'), render: value => value || '—' },
        { key: 'billing_cycle', label: t('plans.cycle'), render: value => t(`plans.${value}`, { defaultValue: value }) },
        { key: 'price', label: t('plans.price'), render: (value, row) => `${value} ${row.currency}` },
        { key: 'is_active', label: t('users.status'), render: value => t(value ? 'plans.active' : 'plans.inactive') },
    ]
    const actions = plan => <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" aria-label={t('plans.edit')} onClick={() => openDialog('edit', plan)} startIcon={<Pencil size={18} />} />
        <Button variant="ghost" size="icon" aria-label={t('plans.delete')} onClick={() => openDialog('delete', plan)} startIcon={<Trash2 size={18} />} />
    </div>

    return <div className="space-y-6">
        <PageHeader title={t('plans.title')} />
        <SubscriptionRecords />
        <SubscriptionRequests />
        <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-end gap-4">
                <div className="w-full max-w-sm"><SearchInput value={search} placeholder={t('plans.search')}
                    onChange={event => changeFilter(setSearch, event.target.value)} /></div>
                <div className="w-full sm:w-48"><Select label={t('plans.cycle')} value={cycle}
                    onChange={event => changeFilter(setCycle, event.target.value)}
                    options={[{ value: '', label: t('plans.allCycles') }, ...cycles]} /></div>
            </div>
            <Button startIcon={<Plus size={18} />} onClick={() => openDialog('create')}>{t('plans.create')}</Button>
        </div>
        {notice && <p role="status" className="text-success">{t(`plans.${notice}`)}</p>}
        <DataTable columns={columns} rows={plans} actions={actions} loading={loading} error={error ? t(`plans.${error}`) : undefined} />
        {meta && !loading && <Pagination meta={meta} onPageChange={next => { setPage(next); setLoading(true); setError('') }} />}
        <Modal open={dialog?.mode === 'create' || dialog?.mode === 'edit'} onClose={closeDialog}
            title={t(dialog?.mode === 'edit' ? 'plans.edit' : 'plans.create')}>
            <form noValidate onSubmit={savePlan} className="space-y-4">
                <Input label={t('users.name')} required maxLength={100} value={form.name} disabled={busy}
                    error={fieldErrors.name} onChange={event => setForm({ ...form, name: event.target.value })} />
                <Textarea label={t('plans.description')} value={form.description} disabled={busy}
                    error={fieldErrors.description} onChange={event => setForm({ ...form, description: event.target.value })} />
                <Select label={t('plans.cycle')} required value={form.billing_cycle} options={cycles} disabled={busy}
                    error={fieldErrors.billing_cycle} onChange={event => setForm({ ...form, billing_cycle: event.target.value })} />
                <Input label={t('plans.price')} required type="number" min={0} step="any" value={form.price} disabled={busy}
                    error={fieldErrors.price} onChange={event => setForm({ ...form, price: event.target.value })} />
                <Input label={t('plans.currency')} required maxLength={3} value={form.currency} disabled={busy}
                    error={fieldErrors.currency} onChange={event => setForm({ ...form, currency: event.target.value })} />
                <Select label={t('users.status')} value={String(form.is_active)} disabled={busy}
                    options={[{ value: 'true', label: t('plans.active') }, { value: 'false', label: t('plans.inactive') }]}
                    error={fieldErrors.is_active} onChange={event => setForm({ ...form, is_active: event.target.value === 'true' })} />
                {dialogError && <ErrorMessage>{t(`plans.${dialogError}`)}</ErrorMessage>}
                <Button type="submit" loading={busy}>{t('save', { ns: 'common' })}</Button>
            </form>
        </Modal>
        <ConfirmDialog open={dialog?.mode === 'delete'} title={t('plans.delete')} onClose={closeDialog}
            onConfirm={deletePlan} busy={busy} confirmLabel={t('remove', { ns: 'common' })}>
            <p>{t('plans.confirmDelete')}</p>
            {dialogError && <ErrorMessage>{t(`plans.${dialogError}`)}</ErrorMessage>}
        </ConfirmDialog>
    </div>
}

function SubscriptionRecords() {
    const { t } = useTranslation()
    const [page, setPage] = useState(1)
    const [result, setResult] = useState(null)
    const [error, setError] = useState(false)
    const [version, setVersion] = useState(0)

    useEffect(() => {
        const controller = new AbortController()
        api.get('/admin/subscriptions', { params: { page }, signal: controller.signal })
            .then(response => { if (!controller.signal.aborted) setResult(response.data.data) })
            .catch(() => { if (!controller.signal.aborted) setError(true) })
        return () => controller.abort()
    }, [page, version])

    function refresh(next) {
        setResult(null)
        setError(false)
        setPage(next)
        setVersion(value => value + 1)
    }

    const columns = [
        { key: 'user', label: t('billingStudent'), render: user => user?.email || user?.name || '—' },
        { key: 'subscription_plan', label: t('billingPlan'), render: plan => plan?.name || '—' },
        { key: 'status', label: t('status'), render: status => t('billingStatuses.' + status, status) },
        { key: 'starts_at', label: t('billingStarts'), render: value => value ? formatDate(value) : '—' },
        { key: 'ends_at', label: t('billingEnds'), render: value => value ? formatDate(value) : '—' },
    ]

    return <section className="space-y-3 rounded-md border border-border p-4">
        <div className="flex items-center justify-between gap-3">
            <h2>{t('billingRecords')}</h2>
            <Button variant="outline" onClick={() => refresh(page)}>{t('retry')}</Button>
        </div>
        {error ? <ErrorMessage>{t('planRequestError')}</ErrorMessage> : <>
            <DataTable columns={columns} rows={result?.data || []} loading={!result} label={t('billingRecords')} />
            {result && <Pagination meta={result} onPageChange={refresh} />}
        </>}
    </section>
}

function SubscriptionRequests() {
    const { t } = useTranslation()
    const [page, setPage] = useState(1)
    const [result, setResult] = useState(null)
    const [selection, setSelection] = useState(null)
    const [error, setError] = useState(false)
    const [busy, setBusy] = useState(false)
    const [version, setVersion] = useState(0)

    useEffect(() => {
        const controller = new AbortController()
        api.get('/admin/subscription-requests', { params: { page }, signal: controller.signal })
            .then(response => { if (!controller.signal.aborted) setResult(response.data.data) })
            .catch(() => { if (!controller.signal.aborted) setError(true) })
        return () => controller.abort()
    }, [page, version])

    function refresh(next) {
        setPage(next)
        setResult(null)
        setError(false)
        setVersion(value => value + 1)
    }

    async function review() {
        if (busy || !selection) return
        setBusy(true)
        try {
            await getCsrfCookie()
            await api.patch('/admin/subscription-requests/' + selection.row.id, { decision: selection.decision })
            refresh(result.data.length === 1 ? Math.max(1, page - 1) : page)
        } catch {
            setError(true)
        } finally {
            setSelection(null)
            setBusy(false)
        }
    }

    return <section className="space-y-3 rounded-md border border-border p-4">
        <div className="flex items-center justify-between gap-3">
            <h2>{t('planRequests')}</h2>
            <Button variant="outline" disabled={busy} onClick={() => refresh(page)}>{t('reloadRequests')}</Button>
        </div>
        {error && <ErrorMessage>{t('planRequestError')}</ErrorMessage>}
        {!result && !error && <p role="status">{t('loading')}</p>}
        {result?.total === 0 && <p>{t('noPlanRequests')}</p>}
        {result?.data.map(row => <div key={row.id} className="flex flex-wrap items-center gap-3">
            <bdi>{row.user?.email ?? '#' + row.user_id}</bdi>
            <bdi>{row.subscription_plan?.name} · {row.subscription_plan?.price} {row.subscription_plan?.currency}</bdi>
            <Button disabled={busy || !row.subscription_plan?.is_active || row.user?.status !== 'active'}
                onClick={() => setSelection({ row, decision: 'activate' })}>{t('activatePlan')}</Button>
            <Button variant="outline" disabled={busy}
                onClick={() => setSelection({ row, decision: 'decline' })}>{t('declinePlan')}</Button>
        </div>)}
        {result && <Pagination meta={result} onPageChange={refresh} disabled={busy} />}
        <ConfirmDialog open={Boolean(selection)} title={t('planRequests')} onClose={() => !busy && setSelection(null)}
            onConfirm={review} busy={busy} confirmLabel={t(selection?.decision === 'activate' ? 'activatePlan' : 'declinePlan')}>
            <p><bdi>{selection?.row.user?.email}</bdi> · <bdi>{selection?.row.subscription_plan?.name}</bdi></p>
            {selection?.decision === 'activate' && <p>{t('manualPlanConfirm')}</p>}
        </ConfirmDialog>
    </section>
}

export default PlansPage
