import { useTranslation } from 'react-i18next'
import Card from '../../../components/common/Card'
import StatCard from '../../../components/common/StatCard'
import EmptyState from '../../../components/feedback/EmptyState'

function Breakdown({ title, rows }) {
    const max = Math.max(1, ...rows.map(row => row.count))
    return <Card title={title}>
        {!rows.length && <EmptyState />}
        <dl className="space-y-4">
            {rows.map((row, index) => (
                <div key={index} className="grid grid-cols-[1fr_auto] items-center gap-2">
                    <dt className="min-w-0 wrap-anywhere"><bdi>{row.name}</bdi></dt>
                    <dd className="font-semibold tabular-nums">{row.count}</dd>
                    <div aria-hidden="true" className="col-span-2 h-2 overflow-hidden rounded-full bg-surface-hover">
                        <div className="h-full rounded-full bg-primary" style={{ width: row.count * 100 / max + '%' }} />
                    </div>
                </div>
            ))}
        </dl>
    </Card>
}

export default function ReportResults({ type, data }) {
    const { t } = useTranslation('adminDashboard')

    function statusRows(counts) {
        return Object.entries(counts).map(([key, count]) => ({ name: t('reports.' + key), count }))
    }

    function monthlyRows(months) {
        return months.labels.map((name, index) => ({ name, count: months.values[index] }))
    }

    if (type === 'users') {
        return <div className="grid gap-4 sm:grid-cols-2">
            <StatCard className="ink" label={t('studentRegistrations')} value={data.student_registrations} />
            <StatCard label={t('instructorRegistrations')} value={data.instructor_registrations} />
            <Breakdown title={t('navigation:students')} rows={statusRows(data.students_by_status)} />
            <Breakdown title={t('navigation:instructors')} rows={statusRows(data.instructors_by_status)} />
            <Breakdown title={t('reports.monthlyStudents')} rows={monthlyRows(data.monthly_students)} />
            <Breakdown title={t('reports.monthlyInstructors')} rows={monthlyRows(data.monthly_instructors)} />
        </div>
    }

    if (type === 'courses') {
        return <div className="grid gap-4 sm:grid-cols-2">
            <StatCard className="ink sm:col-span-2" label={t('totalCourses')} value={data.total_courses} />
            <Breakdown title={t('coursesByStatus')} rows={statusRows(data.by_status)} />
            <Breakdown title={t('reports.top')} rows={data.most_enrolled.map(course => ({
                name: course.title, count: course.enrollments_count,
            }))} />
            <Breakdown title={t('reports.byCategory')} rows={data.by_category} />
            <Breakdown title={t('reports.byLevel')} rows={data.by_level} />
        </div>
    }

    if (type === 'enrollments') {
        return <div className="grid gap-4 sm:grid-cols-2">
            <StatCard className="ink" label={t('totalEnrollments')} value={data.total_enrollments} />
            <StatCard label={t('reports.rate')} value={data.completion_rate + '%'} />
            <StatCard label={t('reports.active')} value={data.active_enrollments} />
            <StatCard label={t('reports.completed')} value={data.completed_enrollments} />
            <Breakdown title={t('reports.monthlyEnrollments')} rows={monthlyRows(data.monthly_enrollments)} />
        </div>
    }

    return <div className="grid gap-4 sm:grid-cols-2">
        <StatCard className="ink" label={t('reports.placed')} value={data.placement_completed} />
        <StatCard label={t('reports.waiting')} value={data.placement_not_completed} />
        <div className="sm:col-span-2">
            <Breakdown title={t('studentsByLevel')} rows={data.students_by_level} />
        </div>
    </div>
}
