import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../components/common/PageHeader'
import Card from '../../../components/common/Card'
import StatCard from '../../../components/common/StatCard'
import DataTable from '../../../components/tables/DataTable'
import Pagination from '../../../components/tables/Pagination'
import useInstructorResource from './useInstructorResource'
import ManagementState from './ManagementState'
import Filters from './Filters'
import formatDate from '../../../utils/formatDate'

export default function ReviewsPage() {
  const { t, i18n } = useTranslation('instructorManagement')
  const [params, setParams] = useState({ page: 1 })
  const courses = useInstructorResource('coursesOptions', '/api/instructor/courses', {}, 'all')
  const resource = useInstructorResource('reviews', '/api/instructor/reviews', params)
  const data = resource.data
  const rating = value => value == null ? '—' : Number(value).toFixed(2) + ' / 5'
  return <div className="space-y-6">
    <PageHeader title={t('reviews')} />
    <Filters courses={courses.data ?? []} ratings onApply={data => setParams({ ...data, page: 1 })} />
    {courses.error && <ManagementState resource={courses} />}
    <ManagementState resource={resource}>
      {data && <>
        <div className="grid gap-4 sm:grid-cols-2">
          <StatCard label={t('course_rating')} value={rating(data.average_course_rating)} />
          <StatCard label={t('instructor_rating')} value={rating(data.average_instructor_rating)} />
        </div>
        <Card>
          <DataTable label={t('reviews')} rows={data.reviews.data} columns={[
            { key: 'user', label: t('student'), render: value => value?.name ?? '—' },
            { key: 'course', label: t('course'), render: value => value?.title ?? '—' },
            { key: 'course_rating', label: t('course_rating'), render: rating },
            { key: 'instructor_rating', label: t('instructor_rating'), render: rating },
            { key: 'comment', label: t('comment'), render: value => <p dir="auto" className="max-w-80 whitespace-pre-wrap">{value || '—'}</p> },
            { key: 'created_at', label: t('date'), render: value => formatDate(value, { dateStyle: 'medium' }, i18n.language) },
          ]} />
          <Pagination meta={data.reviews} onPageChange={page => setParams(old => ({ ...old, page }))} />
        </Card>
      </>}
    </ManagementState>
  </div>
}
