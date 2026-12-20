import Button from '../../../../components/common/Button'
import Skeleton from '../../../../components/feedback/Skeleton'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { BookOpen, ClipboardList, Layers, Users } from 'lucide-react'
import api from '../../../../api/axios'
import PageHeader from '../../../../components/common/PageHeader'
import Card from '../../../../components/common/Card'
import Badge from '../../../../components/common/Badge'
import ErrorMessage from '../../../../components/feedback/ErrorMessage'
import EmptyState from '../../../../components/feedback/EmptyState'
import formatDate from '../../../../utils/formatDate'
import DashboardStats from '../components/DashboardStats'
import DashboardCharts from '../components/DashboardCharts'

export default function DashboardPage() {
  const { t } = useTranslation()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const [refresh, setRefresh] = useState(0)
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
  }, [refresh])

  const actions = [
    { label: 'manageUsers', to: '/admin/users', icon: Users },
    { label: 'applications', to: '/admin/applications', icon: ClipboardList },
    { label: 'publishedCourses', to: '/admin/courses', icon: BookOpen },
  ]

  return <div className="space-y-4">
    <PageHeader title={t('dashboardUi.adminTitle')} description={t('dashboardUi.adminDescription')}
      actions={<Link className="dashboard-primary-link" to="/admin/reports">{t('dashboardUi.viewReports')}</Link>} />
    <div className="dashboard-quick-links" aria-label={t('dashboardUi.quickActions')}>
      {actions.map(({ label, to, icon: Icon }) => <Link className="dashboard-quick-link" to={to} key={to}>
        <Icon size={17} />{label === 'publishedCourses' ? t('navigation:catalog') : t('dashboardUi.' + label)}
      </Link>)}
      <Link className="dashboard-quick-link" to="/admin/levels"><Layers size={17} />{t('navigation:levels')}</Link>
    </div>
    {loading ? <Skeleton lines={6} /> : error ? <div className="space-y-3"><ErrorMessage>{t('adminDashboard:loadError')}</ErrorMessage>
      <Button variant="outline" onClick={() => { setLoading(true); setError(false); setRefresh(value => value + 1) }}>{t('common:ux.retry')}</Button></div>
      : !data || !Object.keys(data).length ? <EmptyState /> : <>
        <DashboardStats data={data} />
        <DashboardCharts data={data} />
        <Card title={t('dashboardUi.pendingApplications')} actions={
          <Link className="dashboard-quick-link" to="/admin/applications">{t('dashboard:viewAll')}</Link>
        }>
          {data.recent_pending_applications?.length ? data.recent_pending_applications.map(applicant =>
            <div className="dashboard-application-row" key={applicant.id}>
              <span className="dashboard-role-mark" aria-hidden>{applicant.name?.slice(0, 2).toUpperCase()}</span>
              <div><strong dir="auto">{applicant.name}</strong><small>{applicant.email}</small></div>
              <small>{applicant.application?.created_at ? formatDate(applicant.application.created_at) : '—'}</small>
              <Badge tone="warning">{t('dashboardUi.pending')}</Badge>
              <Link className="dashboard-quick-link" to="/admin/applications">{t('dashboardUi.review')}</Link>
            </div>) : <EmptyState title={t('dashboardUi.noApplications')} />}
        </Card>
        <details>
          <summary>{t('dashboardUi.additionalAnalytics')}</summary>
          <div className="mt-4 space-y-4">
            <div className="dashboard-stats">
              {[
                ['totalUsers', data.total_users], ['totalInstructors', data.total_instructors],
                ['totalCourses', data.total_courses], ['confirmedRevenue', data.confirmed_revenue],
              ].map(([label, value]) => <div className="ui-card rounded-lg border border-border bg-surface" key={label}>
                <p className="dashboard-section-label">{t('adminDashboard:' + label)}</p>
                <strong className="text-xl text-heading">{value ?? '—'}</strong>
              </div>)}
            </div>
            <DashboardCharts data={data} additional />
          </div>
        </details>
      </>}
  </div>
}
