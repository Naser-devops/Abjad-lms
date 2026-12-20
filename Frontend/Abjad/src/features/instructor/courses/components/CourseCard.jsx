import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { BookOpen, Users } from 'lucide-react'
import Card from '../../../../components/common/Card'
import ContentImage from '../../ContentImage'
import getImageUrl from '../../../../utils/getImageUrl'
import CourseStatus from './CourseStatus'
import CourseActions from './CourseActions'

export default function CourseCard({ course, onAction, busy, returnQuery }) {
  const { t } = useTranslation('courses')
  return <Card className="flex min-w-0 flex-col gap-3">
    <Link to={'/instructor/courses/' + course.id} state={{ fromCourseSearch: returnQuery }} aria-label={course.title}>
      <ContentImage src={getImageUrl(course.thumbnail)} className="aspect-video w-full" />
    </Link>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <CourseStatus status={course.status} />
      <CourseActions course={course} onAction={action => onAction(course, action)} busy={busy} />
    </div>
    <Link className="text-xl font-semibold text-heading hover:underline" dir="auto" to={'/instructor/courses/' + course.id} state={{ fromCourseSearch: returnQuery }}>{course.title}</Link>
    <p className="line-clamp-2 text-sm text-muted" dir="auto">{course.description}</p>
    <div className="flex flex-wrap gap-2 text-sm text-muted">
      <span dir="auto">{course.category?.name ?? '—'}</span><span aria-hidden>·</span><span dir="auto">{course.level?.name ?? '—'}</span>
    </div>
    <div className="mt-auto flex flex-wrap gap-4 border-t border-border pt-3 text-sm">
      <span className="flex gap-2"><BookOpen size={18} />{t('lessons')}: {course.lessons_count ?? '—'}</span>
      <span className="flex gap-2"><Users size={18} />{t('enrollments')}: {course.enrollments_count ?? '—'}</span>
    </div>
  </Card>
}
