import { useTranslation } from 'react-i18next'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts'
import Card from '../../../../components/common/Card'
import ChartValues from '../../../../components/common/ChartValues'
import EmptyState from '../../../../components/feedback/EmptyState'

const chartColors = ['var(--dashboard-chart-muted)', 'var(--dashboard-chart)', 'var(--color-warning)']

function ChartCard({ data, title, statuses = false, donut = false }) {
  const { t } = useTranslation('adminDashboard')
  const labels = data?.labels
  const values = data?.values
  const points = Array.isArray(labels) && Array.isArray(values)
    ? labels.flatMap((label, index) => values[index] == null ? [] : [{
      label: statuses ? t('status.' + label, { defaultValue: label }) : label,
      total: Number(values[index]),
    }]) : []
  const total = points.reduce((sum, point) => sum + point.total, 0)

  return <Card title={title}>
    {!points.length || (donut && !total) ? <EmptyState /> : donut ? <div className="dashboard-donut-layout">
      <div className="dashboard-chart relative" dir="ltr" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart accessibilityLayer={false}>
            <Pie data={points} dataKey="total" nameKey="label" innerRadius="63%" outerRadius="87%"
              stroke="var(--color-surface)" isAnimationActive={false}>
              {points.map((point, index) => <Cell key={point.label} fill={chartColors[index % chartColors.length]} />)}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          <strong className="text-2xl text-heading">{total}</strong>
          <span className="text-xs text-muted">{t('count')}</span>
        </div>
      </div>
      <ul className="grid gap-2">
        {points.map((point, index) => <li className="flex items-center gap-2 text-sm" key={point.label}>
          <span className="size-2.5 rounded-sm" style={{ background: chartColors[index % chartColors.length] }} />
          <span className="flex-1">{point.label}</span><strong>{point.total}</strong>
        </li>)}
      </ul>
    </div> : <>
    <div className="dashboard-chart" dir="ltr" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart accessibilityLayer={false} data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--color-border)" />
          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
          <YAxis allowDecimals={false} width={30} axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
          <Tooltip />
          <Bar dataKey="total" name={t('count')} fill="var(--dashboard-chart)" radius={[4, 4, 0, 0]}
            maxBarSize={28} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
    <ChartValues points={points} />
    </>}
  </Card>
}

export default function DashboardCharts({ data, additional = false }) {
  const { t } = useTranslation('adminDashboard')
  const series = additional ? [
    { key: 'monthly_student_registrations', title: 'studentRegistrations' },
    { key: 'monthly_instructor_registrations', title: 'instructorRegistrations' },
    { key: 'enrollments_by_status', title: 'enrollmentsByStatus', statuses: true },
    { key: 'students_by_level', title: 'studentsByLevel' },
  ] : [
    { key: 'monthly_course_enrollments', title: 'monthlyEnrollments' },
    { key: 'courses_by_status', title: 'coursesByStatus', statuses: true, donut: true },
  ]
  return <div className={additional ? 'grid gap-4 md:grid-cols-2' : 'dashboard-columns'}>
    {series.map(({ key, title, statuses, donut }) => <ChartCard key={key} data={data?.[key]}
      title={t(title)} statuses={statuses} donut={donut} />)}
  </div>
}
