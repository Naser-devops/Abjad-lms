import { useTranslation } from 'react-i18next'
import { BookOpen } from 'lucide-react'
import Card from '../../../../components/common/Card'
import Badge from '../../../../components/common/Badge'
import Button from '../../../../components/common/Button'
import DataTable from '../../../../components/tables/DataTable'
import EmptyState from '../../../../components/feedback/EmptyState'
import Skeleton from '../../../../components/feedback/Skeleton'
import ContentImage from '../../ContentImage'
import getImageUrl from '../../../../utils/getImageUrl'

export default function RecentCourses({ courses = [], loading, onViewAll, onViewCourse }) {
  const { t } = useTranslation('dashboard')
  const tones = { published: 'success', draft: 'warning', archived: 'neutral' }
  const rows = courses.map(course => ({
    ...course,
    title: <span className="flex items-center gap-2 font-semibold text-heading">
      {course.thumbnail ? <ContentImage src={getImageUrl(course.thumbnail)} className="size-9 shrink-0" />
        : <span className="dashboard-role-mark"><BookOpen size={18} /></span>}
      <span dir="auto">{course.title}</span>
    </span>,
    status: <Badge tone={tones[course.status] ?? 'neutral'}>
      {t('common:' + course.status, { defaultValue: course.status })}</Badge>,
  }))
  return <Card title={t('recentCourses')} actions={
    <Button variant="ghost" size="sm" onClick={onViewAll} disabled={!onViewAll}>{t('viewAll')}</Button>
  }>
    {loading ? <Skeleton lines={4} /> : <DataTable label={t('recentCourses')}
      columns={[{ key: 'title', label: t('course') }, { key: 'status', label: t('status') }]}
      rows={rows} empty={<EmptyState title={t('noCourses')} description={t('noCoursesDescription')} />}
      actions={onViewCourse && (row => <Button variant="ghost" size="sm" onClick={() => onViewCourse(row.id)}>{t('details')}</Button>)} />}
  </Card>
}
