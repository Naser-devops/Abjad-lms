import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../../components/common/PageHeader'
import Select from '../../../../components/forms/Select'
import Input from '../../../../components/forms/Input'
import DataTable from '../../../../components/tables/DataTable'
import Pagination from '../../../../components/tables/Pagination'
import api from '../../../../api/axios'

function PaymentsPage() {
    const { t, i18n } = useTranslation('adminDashboard')
    const [status, setStatus] = useState('')
    const [method, setMethod] = useState('')
    const [dateFrom, setDateFrom] = useState('')
    const [dateTo, setDateTo] = useState('')
    const [page, setPage] = useState(1)
    const [payments, setPayments] = useState([])
    const [meta, setMeta] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        const controller = new AbortController()
        const timer = setTimeout(async () => {
            try {
                const response = await api.get('/admin/payments', {
                    signal: controller.signal,
                    params: { status: status || undefined, payment_method: method || undefined,
                        date_from: dateFrom || undefined, date_to: dateTo || undefined, page, per_page: 10 },
                })
                if (controller.signal.aborted) return
                const paginator = response.data.data
                if (!paginator || !Array.isArray(paginator.data)) throw new Error('Invalid response')
                setPayments(paginator.data)
                setMeta(paginator)
            } catch (err) {
                if (controller.signal.aborted) return
                setPayments([])
                setMeta(null)
                setError(err.response?.status === 401 ? 'authRequired' : 'failed')
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }, 300)
        return () => { clearTimeout(timer); controller.abort() }
    }, [status, method, dateFrom, dateTo, page])

    function changeFilter(setter, value) {
        setter(value)
        setPage(1)
        setLoading(true)
        setError('')
    }

    function formatDate(value) {
        const date = new Date(value)
        return value && !Number.isNaN(date.getTime())
            ? new Intl.DateTimeFormat(i18n.resolvedLanguage || 'en', { dateStyle: 'medium' }).format(date) : '—'
    }

    const columns = [
        { key: 'id', label: t('payments.id') },
        { key: 'subscription', label: t('payments.studentId'), render: value => value?.user_id ?? '—' },
        { key: 'subscription_id', label: t('payments.subscriptionId') },
        { key: 'amount', label: t('payments.amount'), render: (value, row) => value == null ? '—' : `${value} ${row.currency ?? ''}` },
        { key: 'payment_method', label: t('payments.method'), render: value => value ? t(`payments.methods.${value}`, { defaultValue: value }) : '—' },
        { key: 'status', label: t('users.status'), render: value => value ? t(`payments.statuses.${value}`, { defaultValue: value }) : '—' },
        { key: 'paid_at', label: t('payments.paidAt'), render: formatDate },
        { key: 'created_at', label: t('payments.createdAt'), render: formatDate },
    ]

    return <div className="space-y-6">
        <PageHeader title={t('payments.title')} />
        <div className="flex flex-wrap items-end gap-4">
            <div className="w-full sm:w-48"><Select label={t('users.status')} value={status}
                onChange={event => changeFilter(setStatus, event.target.value)}
                options={[{ value: '', label: t('users.allStatuses') }, ...['pending', 'paid', 'failed', 'refunded'].map(value => ({ value, label: t(`payments.statuses.${value}`) }))]} /></div>
            <div className="w-full sm:w-48"><Select label={t('payments.method')} value={method}
                onChange={event => changeFilter(setMethod, event.target.value)}
                options={[{ value: '', label: t('payments.allMethods') }, ...['stripe', 'paypal'].map(value => ({ value, label: t(`payments.methods.${value}`) }))]} /></div>
            <Input type="date" label={t('payments.from')} value={dateFrom} onChange={event => changeFilter(setDateFrom, event.target.value)} />
            <Input type="date" label={t('payments.to')} min={dateFrom || undefined} value={dateTo} onChange={event => changeFilter(setDateTo, event.target.value)} />
        </div>
        <DataTable columns={columns} rows={payments} loading={loading} error={error ? t(`payments.${error}`) : undefined} />
        {meta && !loading && <Pagination meta={meta} onPageChange={next => { setPage(next); setLoading(true); setError('') }} />}
    </div>
}

export default PaymentsPage
