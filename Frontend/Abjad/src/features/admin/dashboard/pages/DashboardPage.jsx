import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import api from '../../../../api/axios'
import PageHeader from '../../../../components/common/PageHeader'
import Loader from '../../../../components/feedback/Loader'
import ErrorMessage from '../../../../components/feedback/ErrorMessage'
import EmptyState from '../../../../components/feedback/EmptyState'
import DashboardStats from '../components/DashboardStats'
import DashboardCharts from '../components/DashboardCharts'

function DashboardPage() {
    const { t } = useTranslation('navigation')
    const { t: tAdmin } = useTranslation('adminDashboard')
    const [data, setData] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(false)

    useEffect(() => {
        const controller = new AbortController()

        async function fetchDashboard() {
            try {
                const response = await api.get('/admin/dashboard', { signal: controller.signal })
                if (!controller.signal.aborted) setData(response.data.data ?? null)
            } catch {
                if (!controller.signal.aborted) setError(true)
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }

        fetchDashboard()
        return () => controller.abort()
    }, [])

    return (
        <div className="space-y-6">
            <PageHeader title={t('dashboard')} />
            {loading ? <Loader /> : error ? (
                <ErrorMessage>{tAdmin('loadError')}</ErrorMessage>
            ) : !data || Object.keys(data).length === 0 ? <EmptyState /> : (
                <>
                    <DashboardStats data={data} loading={loading} />
                    <DashboardCharts data={data} />
                </>
            )}
        </div>
    )
}

export default DashboardPage
