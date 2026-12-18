import { useTranslation } from 'react-i18next'
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import EmptyState from '../../../../components/feedback/EmptyState'

function DashboardCharts({ data }) {
    const { t } = useTranslation('adminDashboard')
    const series = [
        { key: 'monthly_student_registrations', title: 'studentRegistrations' },
        { key: 'monthly_instructor_registrations', title: 'instructorRegistrations' },
        { key: 'monthly_course_enrollments', title: 'monthlyEnrollments' },
        { key: 'enrollments_by_status', title: 'enrollmentsByStatus', statuses: true },
        { key: 'students_by_level', title: 'studentsByLevel' },
        { key: 'courses_by_status', title: 'coursesByStatus', statuses: true },
    ]

    return (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            {series.map(({ key, title, statuses }) => {
                const labels = data?.[key]?.labels
                const values = data?.[key]?.values
                const points = Array.isArray(labels) && Array.isArray(values)
                    ? labels.flatMap((label, index) => values[index] == null ? [] : [{
                        label: statuses ? t(`status.${label}`, { defaultValue: label }) : label,
                        total: values[index],
                    }])
                    : []

                return (
                    <div key={key} className="min-w-0 rounded-xl border border-border bg-surface p-5">
                        <h3 className="mb-4 text-lg font-semibold text-heading">{t(title)}</h3>
                        {points.length ? (
                            <div className="h-72">
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={points}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="label" />
                                        <YAxis allowDecimals={false} />
                                        <Tooltip />
                                        <Line type="monotone" dataKey="total" name={t('count')}
                                            stroke="var(--color-primary)" strokeWidth={2} />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        ) : <EmptyState />}
                    </div>
                )
            })}
        </div>
    )
}

export default DashboardCharts
