import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Download, Search } from 'lucide-react'
import api from '../../../../api/axios'
import PageHeader from '../../../../components/common/PageHeader'
import Card from '../../../../components/common/Card'
import Button from '../../../../components/common/Button'
import Input from '../../../../components/forms/Input'
import Select from '../../../../components/forms/Select'
import Loader from '../../../../components/feedback/Loader'
import ErrorMessage from '../../../../components/feedback/ErrorMessage'
import downloadFile from '../../downloadFile'
import ReportResults from '../ReportResults'

const initial = { type: 'users', from: '', to: '' }

export default function ReportsPage() {
    const { t } = useTranslation('adminDashboard')
    const [form, setForm] = useState(initial)
    const [filters, setFilters] = useState(initial)
    const [data, setData] = useState(null)
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(true)
    const [exporting, setExporting] = useState(false)
    const invalid = Boolean(form.from && form.to && form.to < form.from)
    const changed = form.type !== filters.type || form.from !== filters.from || form.to !== filters.to
    const types = ['users', 'courses', 'enrollments', 'levels']
    const path = '/admin/reports/' + filters.type

    useEffect(() => {
        const controller = new AbortController()
        async function load() {
            try {
                const response = await api.get(path, {
                    signal: controller.signal,
                    params: { date_from: filters.from || undefined, date_to: filters.to || undefined },
                })
                if (!controller.signal.aborted) setData(response.data.data)
            } catch (error) {
                if (!controller.signal.aborted) {
                    setError(error.response?.status === 422 ? 'reports.invalid' : 'reports.failed')
                }
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }
        load()
        return () => controller.abort()
    }, [path, filters])

    function apply(values) {
        setLoading(true)
        setData(null)
        setError('')
        setFilters({ ...values })
    }

    async function exportReport() {
        setExporting(true)
        setError('')
        try {
            await downloadFile(path + '/export', filters.type + '-report', {
                date_from: filters.from || undefined, date_to: filters.to || undefined,
            })
        } catch {
            setError('reports.exportFailed')
        } finally {
            setExporting(false)
        }
    }

    return <div className="space-y-6">
        <PageHeader title={t('navigation:analysis')} description={t('reports.description')}
            actions={<Button onClick={exportReport} startIcon={<Download size={18} />}
                disabled={!data || changed || loading} loading={exporting}>{t('reports.export')}</Button>} />
        <Card>
            <form className="grid items-end gap-4 sm:grid-cols-2 wide:grid-cols-4"
                onSubmit={event => { event.preventDefault(); if (!invalid) apply(form) }}>
                <Select label={t('reports.type')} value={form.type}
                    options={types.map(value => ({ value, label: t('reports.' + value) }))}
                    onChange={event => setForm({ ...form, type: event.target.value })} />
                <Input type="date" label={t('reports.from')} value={form.from}
                    onChange={event => setForm({ ...form, from: event.target.value })} />
                <Input type="date" label={t('reports.to')} value={form.to}
                    onChange={event => setForm({ ...form, to: event.target.value })} />
                <div className="flex flex-wrap gap-2">
                    <Button type="submit" disabled={invalid || exporting} startIcon={<Search size={16} />}>
                        {t('reports.apply')}
                    </Button>
                    <Button variant="ghost" disabled={exporting} onClick={() => { setForm(initial); apply(initial) }}>
                        {t('reports.reset')}
                    </Button>
                </div>
            </form>
        </Card>
        {invalid && <ErrorMessage>{t('reports.invalid')}</ErrorMessage>}
        {error && <ErrorMessage>{t(error)}</ErrorMessage>}
        {loading && <Loader />}
        {data && !changed && <ReportResults type={filters.type} data={data} />}
        {changed && !invalid && <p role="status">{t('reports.pending')}</p>}
    </div>
}
