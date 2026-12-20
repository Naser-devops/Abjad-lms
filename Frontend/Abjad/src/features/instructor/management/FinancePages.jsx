import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts'
import PageHeader from '../../../components/common/PageHeader'
import Card from '../../../components/common/Card'
import StatCard from '../../../components/common/StatCard'
import Input from '../../../components/forms/Input'
import Button from '../../../components/common/Button'
import DataTable from '../../../components/tables/DataTable'
import Pagination from '../../../components/tables/Pagination'
import Modal from '../../../components/common/Modal'
import ConfirmDialog from '../../../components/feedback/ConfirmDialog'
import Badge from '../../../components/common/Badge'
import EmptyState from '../../../components/feedback/EmptyState'
import useInstructorResource from './useInstructorResource'
import ManagementState from './ManagementState'
import formatCurrency from '../../../utils/formatCurrency'
import formatDate from '../../../utils/formatDate'

function MoneySummary({ data, currency }) {
  const { t, i18n } = useTranslation('instructorManagement')
  const money = value => formatCurrency(value, currency, i18n.language)
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    {['total_earnings', 'monthly_earnings', 'available_balance', 'pending_withdrawals', 'approved_withdrawals', 'total_withdrawn'].map(field =>
      <StatCard key={field} label={t(field)} value={data?.[field] == null ? '—' : money(data[field])} />)}
  </div>
}

function CurrencyFilter({ currency, onChange }) {
  const { t } = useTranslation('instructorManagement')
  const [value, setValue] = useState(currency)
  return <Card>
    <form className="flex flex-wrap items-end gap-3" onSubmit={event => { event.preventDefault(); if (/^[A-Z]{3}$/.test(value)) onChange(value) }}>
      <Input label={t('currency')} dir="ltr" value={value} maxLength={3} required pattern="[A-Z]{3}" onChange={event => setValue(event.target.value.toUpperCase())} />
      <Button type="submit">{t('apply')}</Button>
    </form>
  </Card>
}

export function EarningsPage() {
  const { t, i18n } = useTranslation('instructorManagement')
  const [currency, setCurrency] = useState('USD')
  const [page, setPage] = useState(1)
  const resource = useInstructorResource('earnings', '/api/instructor/earnings', { currency, page })
  const data = resource.data
  return <div className="space-y-6">
    <PageHeader title={t('earnings')} description={t('revenueSplit')} />
    <CurrencyFilter currency={currency} onChange={value => { setCurrency(value); setPage(1) }} />
    <ManagementState resource={resource}>
      {data && <>
        <MoneySummary data={data} currency={data.currency} />
        <Card title={t('earningsChart')}>
          {data.history.data.length ? <div className="h-64 min-w-0" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart accessibilityLayer={false} data={[...data.history.data].reverse()}><XAxis dataKey="period_month" tickFormatter={value => formatDate(value, { month: 'short', year: 'numeric', timeZone: 'UTC' })} />
                <YAxis /><Tooltip formatter={value => formatCurrency(value, data.currency, i18n.language)} />
                <Bar dataKey="amount" name={t('earnings')} fill="var(--color-primary)" />
              </BarChart>
            </ResponsiveContainer></div> : <EmptyState />}
        </Card>
        <Card title={t('history')}>
          <DataTable label={t('history')} rows={data.history.data} columns={[
            { key: 'period_month', type: 'date', label: t('month'), render: value => formatDate(value, { month: 'short', year: 'numeric', timeZone: 'UTC' }) },
            { key: 'amount', type: 'numeric', label: t('amount'), render: value => formatCurrency(value, data.currency, i18n.language) },
            { key: 'watch_seconds', label: t('watchSeconds') },
            { key: 'status', label: t('common:status'), render: value => <Badge>{t(value, { defaultValue: value })}</Badge> },
          ]} />
          <Pagination meta={data.history} onPageChange={setPage} />
        </Card>
      </>}
    </ManagementState>
  </div>
}

export function WithdrawalsPage() {
  const { t, i18n } = useTranslation('instructorManagement')
  const [currency, setCurrency] = useState('USD')
  const [page, setPage] = useState(1)
  const [confirm, setConfirm] = useState(null)
  const [selected, setSelected] = useState(null)
  const resource = useInstructorResource('withdrawals', '/api/instructor/withdrawals', { currency, page })
  const balance = useInstructorResource('withdrawalBalance', '/api/instructor/earnings', { currency })
  const details = useInstructorResource('withdrawalDetails', selected ? '/api/instructor/withdrawals/' + selected : null)
  const { register, handleSubmit, reset, setError, formState: { errors } } = useForm({ defaultValues: { amount: '' } })
  const money = value => formatCurrency(value, currency, i18n.language)
  async function submit() {
    try {
      await resource.mutate('post', '/api/instructor/withdrawals', { amount: confirm, currency })
      balance.reload(); setConfirm(null); reset()
    } catch (error) {
      if (error.fields?.amount) { setConfirm(null); setError('amount', { message: t('invalidAmount') }) }
    }
  }
  return <div className="space-y-6">
    <PageHeader title={t('withdrawals')} />
    <CurrencyFilter currency={currency} onChange={value => { setCurrency(value); setPage(1); reset(); setConfirm(null) }} />
    <ManagementState resource={balance}>
      {balance.data && <Card className="space-y-4" title={t('requestWithdrawal')}>
        <StatCard label={t('available_balance')} value={money(balance.data.available_balance)} />
        <form noValidate onSubmit={handleSubmit(values => setConfirm(values.amount))} className="flex flex-wrap items-end gap-3">
          <Input label={t('amount') + ' (' + currency + ')'} required inputMode="decimal" error={errors.amount}
            {...register('amount', { validate: value => (/^\d{1,10}(\.\d{1,2})?$/.test(value) && Number(value) > 0 && Number(value) <= Number(balance.data.available_balance)) || t('invalidAmount') })} />
          <Button type="submit" disabled={resource.busy || Number(balance.data.available_balance) <= 0}>{t('requestWithdrawal')}</Button>
        </form>
      </Card>}
    </ManagementState>
    <ManagementState resource={resource}>
      {resource.data && <Card title={t('history')}>
        <DataTable label={t('history')} rows={resource.data.data} columns={[
          { key: 'amount', type: 'numeric', label: t('amount'), render: (value, row) => formatCurrency(value, row.currency, i18n.language) },
          { key: 'status', label: t('common:status'), render: value => <Badge>{t(value, { defaultValue: value })}</Badge> },
          { key: 'requested_at', label: t('date'), render: value => value ? formatDate(value) : '—' },
        ]} actions={row => <Button variant="outline" onClick={() => setSelected(row.id)}>{t('view')}</Button>} />
        <Pagination meta={resource.data} onPageChange={setPage} />
      </Card>}
    </ManagementState>
    <ConfirmDialog title={t('requestWithdrawal')} open={!!confirm} busy={resource.busy} onClose={() => !resource.busy && setConfirm(null)} onConfirm={submit}>
      {confirm && <p>{t('confirmWithdrawal', { amount: money(confirm) })}</p>}
    </ConfirmDialog>
    <Modal open={!!selected} title={t('withdrawalDetails')} onClose={() => setSelected(null)}>
      <ManagementState resource={details}>
        {details.data && <dl className="grid gap-2">
          {['amount', 'currency', 'status', 'requested_at', 'processed_at'].map(field => <div key={field}><dt className="text-muted">{t(field)}</dt>
            <dd>{field.endsWith('_at') ? details.data[field] ? formatDate(details.data[field]) : '—' : field === 'status' ? t(details.data[field], { defaultValue: details.data[field] }) : details.data[field]}</dd></div>)}
        </dl>}
      </ManagementState>
    </Modal>
  </div>
}
