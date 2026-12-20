import { useTranslation } from 'react-i18next'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { ChartNoAxesCombined } from 'lucide-react'
import Card from '../../../../components/common/Card'
import ChartValues from '../../../../components/common/ChartValues'
import EmptyState from '../../../../components/feedback/EmptyState'
import Skeleton from '../../../../components/feedback/Skeleton'

export default function EnrollmentChart({ enrollments = [], loading }) {
  const { t } = useTranslation('dashboard')
  return <Card title={t('monthlyEnrollments')}>
    {loading ? <Skeleton lines={6} /> : !enrollments.length ? <EmptyState
      icon={<ChartNoAxesCombined size={32} />} title={t('noEnrollments')} description={t('noEnrollmentsDescription')} />
      : <>
      <div className="dashboard-chart" dir="ltr" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart accessibilityLayer={false} data={enrollments} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--color-border)" />
            <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
            <YAxis allowDecimals={false} width={30} axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
            <Tooltip />
            <Bar dataKey="total" name={t('enrollments')} fill="var(--dashboard-chart)"
              radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ChartValues points={enrollments.map(({ month, total }) => ({ label: month, total }))} />
      </>}
  </Card>
}
