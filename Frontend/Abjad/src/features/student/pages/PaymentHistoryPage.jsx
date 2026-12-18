import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import Badge from '../../../components/common/Badge'
import Button from '../../../components/common/Button'
import PageHeader from '../../../components/common/PageHeader'
import Input from '../../../components/forms/Input'
import Select from '../../../components/forms/Select'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import Loader from '../../../components/feedback/Loader'
import DataTable from '../../../components/tables/DataTable'
import Pagination from '../../../components/tables/Pagination'
import formatCurrency from '../../../utils/formatCurrency'
import formatDate from '../../../utils/formatDate'
import { getPaymentHistory } from '../api/payments'

export default function PaymentHistoryPage() {
  const { t } = useTranslation()
  const [status, setStatus] = useState('')
  const [method, setMethod] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [filters, setFilters] = useState({})
  const [page, setPage] = useState(1)
  const [payments, setPayments] = useState(null)
  const [errorKey, setErrorKey] = useState('')
  const [filterError, setFilterError] = useState(false)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let active = true
    async function loadPayments() {
      try {
        const data = await getPaymentHistory(page, filters)
        if (active) setPayments(data)
      } catch (error) {
        if (!active) return
        const status = error.response?.status
        if (status === 401 || status === 419) setErrorKey('validation:billingSignIn')
        else if (status === 403) setErrorKey('validation:billingAccess')
        else if (status === 404) setErrorKey('validation:billingNotFound')
        else if (status === 422) setErrorKey('validation:billingFilters')
        else if (status === 503) setErrorKey('validation:billingUnavailable')
        else if (!error.response) setErrorKey('validation:billingNetwork')
        else setErrorKey('validation:billingLoadFailed')
      }
    }
    loadPayments()
    return () => { active = false }
  }, [page, filters, reload])

  function applyFilters(event) {
    event.preventDefault()
    if (dateFrom && dateTo && dateFrom > dateTo) {
      setFilterError(true)
      return
    }
    setFilterError(false)
    setErrorKey('')
    setPayments(null)
    setPage(1)
    setFilters({ status: status, payment_method: method, date_from: dateFrom, date_to: dateTo })
  }

  function clearFilters() {
    setStatus('')
    setMethod('')
    setDateFrom('')
    setDateTo('')
    setFilterError(false)
    setErrorKey('')
    setPayments(null)
    setPage(1)
    setFilters({})
  }

  function changePage(newPage) {
    setPayments(null)
    setErrorKey('')
    setPage(newPage)
  }

  function retry() {
    setPayments(null)
    setErrorKey('')
    setReload(reload + 1)
  }

  const columns = [
    { key: 'id', label: t('billingReference'), render: (value, row) => <bdi>{row.transaction_id || value}</bdi> },
    { key: 'amount', label: t('billingAmount'), render: (value, row) => {
      if (value == null) return '—'
      if (/^[a-z]{3}$/i.test(row.currency || '')) return <bdi>{formatCurrency(Number(value), row.currency.toUpperCase())}</bdi>
      return <bdi>{String(value) + (row.currency ? ' ' + row.currency : '')}</bdi>
    } },
    { key: 'payment_method', label: t('billingMethod'), render: value => value ? t('billingMethods.' + value, value) : '—' },
    { key: 'status', label: t('status'), render: value => {
      let tone = 'neutral'
      if (value === 'paid') tone = 'success'
      else if (value === 'failed') tone = 'error'
      else if (value === 'pending') tone = 'warning'
      else if (value === 'refunded') tone = 'info'
      return <Badge tone={tone}>{value ? t('billingStatuses.' + value, value) : '—'}</Badge>
    } },
    { key: 'created_at', label: t('billingRecorded'), render: value => value ? formatDate(value) : '—' },
    { key: 'paid_at', label: t('billingPaidAt'), render: value => value ? formatDate(value) : '—' },
  ]
  const hasFilters = Boolean(filters.status || filters.payment_method || filters.date_from || filters.date_to)

  return (
    <div className="space-y-6">
      <PageHeader title={t('navigation:payments')} />
      <form onSubmit={applyFilters} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 wide:grid-cols-4">
          <Select label={t('status')} value={status} onChange={event => setStatus(event.target.value)}>
            <option value="">{t('allStatuses')}</option>
            {['pending', 'paid', 'failed', 'refunded'].map(value => <option key={value} value={value}>{t('billingStatuses.' + value)}</option>)}
          </Select>
          <Select label={t('billingMethod')} value={method} onChange={event => setMethod(event.target.value)}>
            <option value="">{t('billingAllMethods')}</option>
            <option value="stripe">{t('billingMethods.stripe')}</option>
            <option value="paypal">{t('billingMethods.paypal')}</option>
          </Select>
          <Input type="date" label={t('billingFrom')} value={dateFrom} onChange={event => setDateFrom(event.target.value)} />
          <Input type="date" label={t('billingTo')} value={dateTo} onChange={event => setDateTo(event.target.value)} />
        </div>
        {filterError && <ErrorMessage>{t('validation:billingDateRange')}</ErrorMessage>}
        <div className="flex flex-wrap gap-3">
          <Button type="submit">{t('billingApply')}</Button>
          <Button variant="outline" onClick={clearFilters}>{t('billingClear')}</Button>
        </div>
      </form>
      {!payments && !errorKey && <Loader />}
      {errorKey && <div className="space-y-3"><ErrorMessage>{t(errorKey)}</ErrorMessage><Button variant="outline" onClick={retry}>{t('retry')}</Button></div>}
      {payments && !errorKey && <>
        <DataTable label={t('navigation:payments')} columns={columns} rows={payments.data}
          empty={<EmptyState title={hasFilters ? t('billingNoMatches') : t('billingNoPayments')} />} />
        <Pagination meta={payments} onPageChange={changePage} />
      </>}
      <Link className="font-semibold text-primary underline" to="/student/subscription">{t('billingMySubscription')}</Link>
    </div>
  )
}
