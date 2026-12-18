import { useEffect, useState } from 'react'
import { BookOpen, Layers } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Avatar from '../../../components/common/Avatar'
import Badge from '../../../components/common/Badge'
import Breadcrumb from '../../../components/common/Breadcrumb'
import Card from '../../../components/common/Card'
import EmptyState from '../../../components/feedback/EmptyState'
import Loader from '../../../components/feedback/Loader'
import CourseSection from '../components/CourseSection'
import CourseEnrollment from '../components/CourseEnrollment'
import GeneralError from '../components/GeneralError'
import { getCourseDetails, getCourseThumbnail } from '../publicApi'

function CourseDetails({ courseId }) {
  const { t } = useTranslation('public')
  const [course, setCourse] = useState(null)
  const [status, setStatus] = useState('loading')
  const [retry, setRetry] = useState(0)
  const [imageFailed, setImageFailed] = useState(false)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    getCourseDetails(courseId, controller.signal)
      .then(data => {
        setCourse(data)
        setStatus('success')
      })
      .catch(error => {
        if (controller.signal.aborted) return
        setStatus(error.response?.status === 404 ? 'missing' : 'error')
      })

    return () => controller.abort()
  }, [courseId, retry])

  const thumbnail = imageFailed ? null : getCourseThumbnail(course?.thumbnail)

  return (
    <div className="grid gap-6 pb-8">
      <Breadcrumb items={[
        { label: t('navigation:home'), to: '/' },
        { label: t('catalog.title'), to: '/courses' },
        { label: course?.title || t('details.title') },
      ]} />

      {status === 'loading' && <Loader />}
      {status === 'missing' && (
        <Card>
          <EmptyState
            title={t('details.missing')}
            action={<Link className="inline-flex min-h-11 items-center font-semibold text-primary underline" to="/courses">{t('details.back')}</Link>}
          />
        </Card>
      )}
      {status === 'error' && (
        <GeneralError
          message={t('details.error')}
          onRetry={() => {
            setStatus('loading')
            setRetry(count => count + 1)
          }}
        />
      )}
      {status === 'success' && (
        <>
          <header className={'grid items-center gap-6 rounded-lg border border-border bg-surface px-5 py-7 sm:px-8 ' + (thumbnail ? 'md:grid-cols-[3fr_2fr]' : '')}>
            <div className="min-w-0">
              <div className="flex flex-wrap gap-2">
                {course.level && <Badge icon={<Layers size={15} aria-hidden="true" />}>{course.level.name}</Badge>}
                {course.category && <Badge icon={<BookOpen size={15} aria-hidden="true" />}>{course.category.name}</Badge>}
              </div>
              <h1 className="mt-4 text-3xl sm:text-4xl" dir="auto">{course.title}</h1>
              {course.description && <p className="mt-3 max-w-prose whitespace-pre-line text-muted" dir="auto">{course.description}</p>}
              {course.instructor?.name && (
                <div className="mt-5 flex items-center gap-3">
                  <Avatar aria-hidden="true" />
                  <div>
                    <p className="text-sm text-muted">{t('details.instructor')}</p>
                    {course.instructor.has_public_profile ? (
                      <Link className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline"
                        dir="auto" to={'/instructors/' + course.instructor.id}>{course.instructor.name}</Link>
                    ) : (
                      <p className="font-semibold text-heading" dir="auto">{course.instructor.name}</p>
                    )}
                  </div>
                </div>
              )}
            </div>
            {thumbnail && (
              <img
                src={thumbnail}
                alt=""
                className="aspect-video w-full rounded-md bg-surface-hover object-cover"
                onError={() => setImageFailed(true)}
              />
            )}
          </header>
          {course.status === 'published' && <CourseEnrollment courseId={course.id} />}
          <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
            <CourseSection courseId={courseId} section="lessons" />
            <CourseSection courseId={courseId} section="reviews" />
          </div>
        </>
      )}
    </div>
  )
}

export default function CourseDetailsPage() {
  const { courseId } = useParams()
  return <CourseDetails key={courseId} courseId={courseId} />
}
