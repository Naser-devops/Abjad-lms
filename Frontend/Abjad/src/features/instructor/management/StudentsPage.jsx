import downloadStudentRoster from '../../../utils/downloadStudentRoster'
import FilterSummary from '../../../components/tables/FilterSummary'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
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
  const [selection, setSelection] = useState({ scope: '', ids: [] })
  const [query, setQuery] = useSearchParams()
  const filters = Object.fromEntries(['search', 'course_id', 'date_from', 'date_to'].map(key => [key, query.get(key) ?? '']))
  const params = { ...filters, page: Math.max(1, Number.parseInt(query.get('page'), 10) || 1) }
  const changeQuery = next => setQuery(Object.fromEntries(Object.entries(next).filter(([, value]) => value)))
  const courses = useInstructorResource('coursesOptions', '/api/instructor/courses', {}, 'all')
  const resource = useInstructorResource('students', '/api/instructor/students', params)
  const scope = JSON.stringify(params)
  const filtered = Object.entries(params).some(([key, value]) => key !== 'page' && value)
  return <div className="space-y-6">
    <PageHeader title={t('students')} description={t('studentHint')} />
    <Filters key={JSON.stringify(filters)} initialValues={filters} courses={courses.data ?? []} dates onApply={data => changeQuery(data)} />
    {courses.error && <ManagementState resource={courses} />}
    <ManagementState resource={resource}>
      <Card>
        <FilterSummary total={resource.data?.total} active={filtered} onClear={() => changeQuery({})} />
        <DataTable mobileCards label={t('students')} rows={resource.data?.data}
          empty={<FilterSummary active={filtered} onClear={() => changeQuery({})} empty />}
          selection={{ ids: selection.scope === scope ? selection.ids : [],
            toggle: id => setSelection(previous => {
              const ids = previous.scope === scope ? previous.ids : []
              return { scope, ids: ids.includes(id) ? ids.filter(value => value !== id) : [...ids, id] }
            }),
            togglePage: (ids, all) => setSelection({ scope, ids: all ? [] : ids }),
            download: rows => downloadStudentRoster(rows, ['ID', t('common:name')]),
          }} columns={[
          { key: 'name', rowHeader: true, label: t('common:name'), render: value => <span dir="auto">{value}</span> },
          { key: 'completed_lessons', label: t('completedLessons') },
          { key: 'lesson_count', label: t('lessons:title') },
          { key: 'progress', mobile: true, type: 'numeric', label: t('progress'), render: (_, row) => row.lesson_count ? Number((row.completed_lessons / row.lesson_count * 100).toFixed(1)) + '%' : '—' },
          { key: 'average_score', type: 'numeric', label: t('averageScore'), render: value => value == null ? '—' : value + '%' },
          { key: 'watch_seconds', type: 'numeric', label: t('watchSeconds') },
        ]} actions={row => <Button variant="outline" aria-label={t('view') + ' · ' + row.name} onClick={() => navigate('/instructor/students/' + row.id)}>{t('view')}</Button>} />
        {resource.data && <Pagination meta={resource.data} onPageChange={page => changeQuery({ ...filters, page })} />}
      </Card>
    </ManagementState>
  </div>
}
