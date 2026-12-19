import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../components/common/PageHeader'
import Card from '../../../components/common/Card'
import DataTable from '../../../components/tables/DataTable'
import Pagination from '../../../components/tables/Pagination'
import Button from '../../../components/common/Button'
import useInstructorResource from './useInstructorResource'
import ManagementState from './ManagementState'
import Filters from './Filters'

export default function StudentsPage() {
  const { t } = useTranslation('instructorManagement')
  const navigate = useNavigate()
  const [params, setParams] = useState({ page: 1 })
  const courses = useInstructorResource('coursesOptions', '/api/instructor/courses', {}, 'all')
  const resource = useInstructorResource('students', '/api/instructor/students', params)
  return <div className="space-y-6">
    <PageHeader title={t('students')} description={t('studentHint')} />
    <Filters courses={courses.data ?? []} dates onApply={data => setParams({ ...data, page: 1 })} />
    {courses.error && <ManagementState resource={courses} />}
    <ManagementState resource={resource}>
      <Card>
        <DataTable label={t('students')} rows={resource.data?.data} columns={[
          { key: 'name', label: t('common:name'), render: value => <span dir="auto">{value}</span> },
          { key: 'completed_lessons', label: t('completedLessons') },
          { key: 'lesson_count', label: t('lessons:title') },
          { key: 'progress', label: t('progress'), render: (_, row) => row.lesson_count ? Number((row.completed_lessons / row.lesson_count * 100).toFixed(1)) + '%' : '—' },
          { key: 'average_score', label: t('averageScore'), render: value => value == null ? '—' : value + '%' },
          { key: 'watch_seconds', label: t('watchSeconds') },
        ]} actions={row => <Button variant="outline" onClick={() => navigate('/instructor/students/' + row.id)}>{t('view')}</Button>} />
        {resource.data && <Pagination meta={resource.data} onPageChange={page => setParams(old => ({ ...old, page }))} />}
      </Card>
    </ManagementState>
  </div>
}
