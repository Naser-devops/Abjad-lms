import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
import toast from 'react-hot-toast'
import api from '../../../api/axios'
import PageHeader from '../../../components/common/PageHeader'
import Button from '../../../components/common/Button'
import StatCard from '../../../components/common/StatCard'
import Card from '../../../components/common/Card'
import DataTable from '../../../components/tables/DataTable'
import Pagination from '../../../components/tables/Pagination'
import EmptyState from '../../../components/feedback/EmptyState'
import useInstructorResource from './useInstructorResource'
import ManagementState from './ManagementState'
import Filters from './Filters'
import { apiError, errorText, queryParams } from '../contentApi'

export default function ReportsPage() {
  const { t } = useTranslation('instructorManagement')
  const [params, setParams] = useState({ page: 1 })
  const [exporting, setExporting] = useState(false)
  const courses = useInstructorResource('coursesOptions', '/api/instructor/courses', {}, 'all')
  const resource = useInstructorResource('reports', '/api/instructor/reports', params)
  const data = resource.data
  async function download() {
    if (exporting) return
    setExporting(true)
    try {
      const response = await api.get('/api/instructor/reports/export', { params: queryParams(params), responseType: 'blob' })
      if (!response.headers['content-type']?.includes('text/csv')) throw new Error('Invalid export')
      const url = URL.createObjectURL(response.data)
      const link = document.createElement('a')
      link.href = url; link.download = 'courses.csv'; link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) { toast.error(errorText(t, apiError(error))) }
    finally { setExporting(false) }
  }
  return <div className="space-y-6">
    <PageHeader title={t('reports')} actions={<Button loading={exporting} onClick={download}>{t('export')}</Button>} />
    <Filters courses={courses.data ?? []} dates search={false} onApply={data => setParams({ ...data, page: 1 })} />
    {courses.error && <ManagementState resource={courses} />}
    <ManagementState resource={resource}>
      {data && <>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label={t('students')} value={data.student_performance.total} />
          <StatCard label={t('courses')} value={data.course_performance.length} />
          <StatCard label={t('enrollments')} value={data.course_performance.reduce((sum, row) => sum + Number(row.enrolled), 0)} />
          <StatCard label={t('completion')} value={data.course_completion_rate + '%'} />
          <StatCard label={t('averageScore')} value={data.average_quiz_score == null ? '—' : Number(data.average_quiz_score).toFixed(1) + '%'} />
          <StatCard label={t('passRate')} value={data.pass_rate + '%'} />
          <StatCard label={t('watchHours')} value={data.total_watch_hours} />
        </div>
        <Card title={t('coursePerformance')}>
          {data.course_performance.length ? <div className="h-64 min-w-0" role="img" aria-label={t('coursePerformance')}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.course_performance}><CartesianGrid stroke="var(--color-border)" />
                <XAxis dataKey="title" tick={{ fill: 'var(--color-muted)' }} /><YAxis tick={{ fill: 'var(--color-muted)' }} />
                <Tooltip contentStyle={{ background: 'var(--color-surface)', color: 'var(--color-text)' }} />
                <Bar dataKey="enrolled" name={t('enrollments')} fill="var(--color-primary)" />
                <Bar dataKey="completed" name={t('completed')} fill="var(--color-success)" />
              </BarChart>
            </ResponsiveContainer></div> : <EmptyState />}
          <DataTable label={t('coursePerformance')} rows={data.course_performance} columns={[
            { key: 'title', label: t('course') }, { key: 'enrolled', label: t('enrollments') },
            { key: 'completed', label: t('completed') }, { key: 'completion_rate', label: t('completion'), render: value => value + '%' },
          ]} />
        </Card>
        <Card title={t('quizPerformance')}>
          <DataTable label={t('quizPerformance')} rows={data.quiz_performance} columns={[
            { key: 'title', label: t('quiz') }, { key: 'type', label: t('type'), render: value => t(value, { defaultValue: value }) },
            { key: 'attempts', label: t('attempts') }, { key: 'average_score', label: t('averageScore'), render: value => value == null ? '—' : value + '%' },
          ]} />
        </Card>
        <Card title={t('mostWatched')}>
          <DataTable label={t('mostWatched')} rows={data.most_watched_lessons} rowKey="lesson_id" columns={[
            { key: 'title', label: t('lesson') }, { key: 'seconds', label: t('watchSeconds') },
          ]} />
        </Card>
        <Card title={t('studentPerformance')}>
          <DataTable label={t('studentPerformance')} rows={data.student_performance.data} columns={[
            { key: 'name', label: t('student') }, { key: 'completed_lessons', label: t('completedLessons') },
            { key: 'lesson_count', label: t('lessons:title') },
            { key: 'progress', label: t('progress'), render: (_, row) => row.lesson_count ? (row.completed_lessons / row.lesson_count * 100).toFixed(1) + '%' : '—' }, { key: 'average_score', label: t('averageScore') },
          ]} />
          <Pagination meta={data.student_performance} onPageChange={page => setParams(old => ({ ...old, page }))} />
        </Card>
      </>}
    </ManagementState>
  </div>
}
