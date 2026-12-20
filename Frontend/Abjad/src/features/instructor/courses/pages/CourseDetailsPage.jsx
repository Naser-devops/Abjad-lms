import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { BookOpen, Users } from 'lucide-react'
import Tabs from '../../../../components/common/Tabs'
import LessonList from '../../lessons/components/LessonList'
import PageHeader from '../../../../components/common/PageHeader'
import Button from '../../../../components/common/Button'
import Card from '../../../../components/common/Card'
import StatCard from '../../../../components/common/StatCard'
import Skeleton from '../../../../components/feedback/Skeleton'
import ContentImage from '../../ContentImage'
import ContentError from '../../ContentError'
import CourseStatus from '../components/CourseStatus'
import CourseActions from '../components/CourseActions'
import CourseActionDialog from '../components/CourseActionDialog'
import getImageUrl from '../../../../utils/getImageUrl'
import formatDate from '../../../../utils/formatDate'
import { youtubeEmbed } from '../youtube'
import { fetchCourse } from '../courseSlice'

export default function CourseDetailsPage() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const selectedTab = params.get('tab')
  const tab = ['lessons', 'preview'].includes(selectedTab) ? selectedTab : 'overview'
  const { t, i18n } = useTranslation('courses')
  const navigate = useNavigate()
  const { state } = useLocation()
  const dispatch = useDispatch()
  const { selected: course, detailStatus, detailError, mutationStatus } = useSelector(state => state.instructorCourses)
  const [confirmation, setConfirmation] = useState(null)
  const [refresh, setRefresh] = useState(0)
  const back = () => navigate('/instructor/courses' + (state?.fromCourseSearch ? '?' + state.fromCourseSearch : ''))

  useEffect(() => {
    const request = dispatch(fetchCourse(id))
    return () => request.abort()
  }, [dispatch, id, refresh])

  if (detailError) return <Card><Button variant="outline" onClick={back}>{t('back')}</Button>
    <ContentError error={detailError} onRetry={() => setRefresh(v => v + 1)} /></Card>
  if (detailStatus !== 'succeeded' || String(course?.id) !== id) return <Card><Skeleton lines={6} /></Card>

  const embed = youtubeEmbed(course.preview_video)
  const date = value => value ? formatDate(value, { dateStyle: 'medium' }, i18n.language) : '—'
  return <div className="space-y-6">
    <PageHeader title={course.title} actions={<div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={back}>{t('back')}</Button>
      <Button variant="secondary" onClick={() => navigate('/instructor/courses/' + id + '/edit', { state })}>{t('common:edit')}</Button>
      <Button variant="outline" onClick={() => navigate('/instructor/quizzes?course_id=' + id)}>{t('instructorManagement:quizzes')}</Button>
      <CourseActions course={course} busy={mutationStatus === 'loading'} details onAction={action => setConfirmation({ course, action })} />
    </div>} />
    {course.status !== 'published' && <Card className="space-y-3">
      <ol className="flex flex-wrap gap-3">
        <li><Button variant="outline" onClick={() => navigate('/instructor/courses/' + id + '/edit', { state })}>{t('common:ux.buildBasics')}</Button></li>
        <li><Button variant="outline" onClick={() => setParams({ tab: 'lessons' }, { state })}>{t('common:ux.buildLessons')} <bdi>({course.lessons_count})</bdi></Button></li>
        <li><Button variant="outline" onClick={() => setParams({ tab: 'preview' }, { state })}>{t('common:ux.buildPreview')}</Button></li>
      </ol>
      <p className="text-sm text-muted">{t(course.lessons_count ? 'common:ux.buildPreviewHint' : 'common:ux.buildNeedLesson')}</p>
      {course.lessons_missing_accessibility_count > 0 && <p className="text-sm text-warning">
        {t('common:ux.accessibilityPending', { count: course.lessons_missing_accessibility_count })}</p>}
    </Card>}
    <Tabs label={t('lessons:title')} value={tab} onChange={value => setParams(value === 'overview' ? {} : { tab: value }, { state })} items={[
      { value: 'overview', label: t('lessons:overview'), content: <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Card className="space-y-4">
              <ContentImage src={getImageUrl(course.thumbnail)} className="aspect-video w-full" />
              <CourseStatus status={course.status} />
              <h2 className="text-xl">{t('description')}</h2>
              <p className="whitespace-pre-wrap" dir="auto">{course.description}</p>
            </Card>
            <div className="grid content-start gap-4">
              <StatCard icon={<BookOpen />} label={t('lessons')} value={course.lessons_count} />
              <StatCard icon={<Users />} label={t('enrollments')} value={course.enrollments_count} />
              <Card title={t('information')}>
                <dl className="space-y-3">
                  {[[t('category'), course.category?.name], [t('level'), course.level?.name], [t('management:created'), date(course.created_at)],
                    [t('publishedAt'), date(course.published_at)]].map(([label, value]) => <div key={label}>
                    <dt className="text-sm text-muted">{label}</dt><dd dir="auto" className="font-medium">{value ?? '—'}</dd>
                  </div>)}
                </dl>
                {course.enrollments_count > 0 && <p className="mt-4 rounded-sm bg-surface-hover p-3 text-sm">{t('deleteProtected')}</p>}
              </Card>
            </div>
          </div>
          {embed && <Card title={t('previewVideo')}>
            <iframe title={t('previewVideo')} src={embed} className="aspect-video w-full rounded-sm" loading="lazy"
              allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen />
          </Card>}
          {course.preview_video && !embed && <Card><p>{t('unsupportedVideo')}</p></Card>}
      </div> },
      { value: 'preview', label: t('common:ux.previewCourse'), content: tab === 'preview' && <Card className="space-y-4">
        <p className="font-semibold text-primary">{t('common:ux.previewCourse')}</p>
        <ContentImage src={getImageUrl(course.thumbnail)} className="aspect-video w-full max-w-xl" />
        <h2 dir="auto">{course.title}</h2>
        <p dir="auto" className="readable-content">{course.description}</p>
        {embed && <iframe title={t('previewVideo')} src={embed} className="aspect-video w-full max-w-xl rounded-sm" loading="lazy" allowFullScreen />}
      </Card> },
      { value: 'lessons', label: t('lessons:title'), content: tab === 'lessons' && <LessonList courseId={id} onChanged={() => setRefresh(v => v + 1)} /> },
    ]} />
    <CourseActionDialog confirmation={confirmation} onClose={() => setConfirmation(null)}
      onSuccess={action => action === 'delete' ? back() : setRefresh(v => v + 1)} />
  </div>
}
