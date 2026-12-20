import formatCurrency from '../../../../utils/formatCurrency'
import SearchInput from '../../../../components/forms/SearchInput'
import { useSearchParams } from 'react-router-dom'
import FilterSummary from '../../../../components/tables/FilterSummary'
import formatDate from '../../../../utils/formatDate'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../../components/common/PageHeader'
import Select from '../../../../components/forms/Select'
import Input from '../../../../components/forms/Input'
import DataTable from '../../../../components/tables/DataTable'
import Pagination from '../../../../components/tables/Pagination'
import api from '../../../../api/axios'

function PaymentsPage() {
    const { t } = useTranslation('adminDashboard')
    const [query, setQuery] = useSearchParams()
    const search = query.get('search') || ''
    const status = query.get('status') || ''
    const method = query.get('payment_method') || ''
    const dateFrom = query.get('date_from') || ''
    const dateTo = query.get('date_to') || ''
    const page = Math.max(1, Number.parseInt(query.get('page'), 10) || 1)
    const activeFilters = [search, status, method, dateFrom, dateTo].some(Boolean)
    const [payments, setPayments] = useState([])
    const [meta, setMeta] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [refresh, setRefresh] = useState(0)

    useEffect(() => {
        const controller = new AbortController()
        const timer = setTimeout(async () => {
            setLoading(true)
            setError('')
            try {
                const response = await api.get('/admin/payments', {
                    signal: controller.signal,
                    params: { search: search.trim() || undefined, status: status || undefined, payment_method: method || undefined,
                        date_from: dateFrom || undefined, date_to: dateTo || undefined, page, per_page: 10 },
                })
                if (controller.signal.aborted) return
                const paginator = response.data.data
                if (!paginator || !Array.isArray(paginator.data)) throw new Error('Invalid response')
                setPayments(paginator.data)
                setMeta(paginator)
            } catch (err) {
                if (controller.signal.aborted) return
                setError(err.response?.status === 401 ? 'authRequired' : 'failed')
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }, 300)
        return () => { clearTimeout(timer); controller.abort() }
    }, [search, status, method, dateFrom, dateTo, page, refresh])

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

    const displayDate = value => value && Number.isFinite(Date.parse(value)) ? formatDate(value, { dateStyle: 'medium' }) : '—'

    const columns = [
        { key: 'id', rowHeader: true, type: 'reference', label: t('payments.id') },
        { key: 'subscription', label: t('payments.studentId'), render: value => value?.user_id ?? '—' },
        { key: 'subscription_id', label: t('payments.subscriptionId') },
        { key: 'amount', mobile: true, type: 'numeric', label: t('payments.amount'), render: (value, row) => value == null ? '—' : formatCurrency(value, row.currency) },
        { key: 'payment_method', label: t('payments.method'), render: value => value ? t(`payments.methods.${value}`, { defaultValue: value }) : '—' },
        { key: 'status', mobile: true, label: t('users.status'), render: value => value ? t(`payments.statuses.${value}`, { defaultValue: value }) : '—' },
        { key: 'paid_at', label: t('payments.paidAt'), type: 'date', render: displayDate },
        { key: 'created_at', label: t('payments.createdAt'), type: 'date', render: displayDate },
    ]

    return <div className="space-y-6">
        <PageHeader title={t('payments.title')} description={t('common:ux.timeZone')} />
        <div className="flex flex-wrap items-end gap-4">
            <SearchInput label={t('common:ux.paymentSearch')} value={search} onChange={event => changeFilter('search', event.target.value)} />
            <div className="w-full sm:w-48"><Select label={t('users.status')} value={status}
                onChange={event => changeFilter('status', event.target.value)}
                options={[{ value: '', label: t('users.allStatuses') }, ...['pending', 'paid', 'failed', 'refunded'].map(value => ({ value, label: t(`payments.statuses.${value}`) }))]} /></div>
            <div className="w-full sm:w-48"><Select label={t('payments.method')} value={method}
                onChange={event => changeFilter('payment_method', event.target.value)}
                options={[{ value: '', label: t('payments.allMethods') }, ...['stripe', 'paypal'].map(value => ({ value, label: t(`payments.methods.${value}`) }))]} /></div>
            <Input type="date" label={t('payments.from')} value={dateFrom} onChange={event => changeFilter('date_from', event.target.value)} />
            <Input type="date" label={t('payments.to')} min={dateFrom || undefined} value={dateTo} onChange={event => changeFilter('date_to', event.target.value)} />
        </div>
        <FilterSummary total={loading || error ? undefined : meta?.total} active={activeFilters} onClear={clearFilters} />
        <DataTable mobileCards label={t('payments.title')} onRetry={retry}
            empty={<FilterSummary active={activeFilters} onClear={clearFilters} empty />} columns={columns} rows={payments} loading={loading} error={error ? t(`payments.${error}`) : undefined} />
        {meta && !loading && <Pagination meta={meta} onPageChange={next => { setPage(next); setLoading(true); setError('') }} />}
    </div>
}

export default PaymentsPage
