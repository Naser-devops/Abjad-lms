import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import { ChevronLeft, ChevronRight, CircleCheck, Clock, Trophy } from 'lucide-react'
import { getEnrollment, getCourseLessons, completeLesson } from '../api/coursePlayer'
import LessonList from '../components/LessonList'
import LessonVideo from '../components/LessonVideo'
import Badge from '../../../components/common/Badge'
import Breadcrumb from '../../../components/common/Breadcrumb'
import Button from '../../../components/common/Button'
import Card from '../../../components/common/Card'
import PageHeader from '../../../components/common/PageHeader'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import Loader from '../../../components/feedback/Loader'
import formatDuration from '../../../utils/formatDuration'

// A lesson opens only when every earlier lesson is complete.
function firstUnfinishedIndex(lessons, completedIds) {
  for (let i = 0; i < lessons.length; i++) {
    if (!completedIds.includes(Number(lessons[i].id))) {
      return i
    }
  }

  return -1
}

export default function CoursePlayerPage({ coursesPath }) {
  const { t } = useTranslation()
  const { enrollmentId } = useParams()
  const validId = /^[1-9][0-9]*$/.test(enrollmentId)

  return (
    <div className="space-y-6">
      <Breadcrumb items={[
        { label: t('navigation:courses'), to: coursesPath },
        { label: t('coursePlayer') },
      ]} />

      {validId ? (
        <CourseContent key={enrollmentId} enrollmentId={enrollmentId} coursesPath={coursesPath} />
      ) : (
        <ErrorMessage>{t('validation:playerNotFound')}</ErrorMessage>
      )}
    </div>
  )
}

function CourseContent({ enrollmentId, coursesPath }) {
  const { t } = useTranslation()
  const playerRef = useRef(null)
  const [course, setCourse] = useState(null)
  const [lessons, setLessons] = useState([])
  const [completedIds, setCompletedIds] = useState([])
  const [courseStatus, setCourseStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [focusMode, setFocusMode] = useState(false)
  const lessonOutline = useRef(null)
  const [lessonsOpen, setLessonsOpen] = useState(false)
  const [justCompleted, setJustCompleted] = useState(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [errorKey, setErrorKey] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadCourse() {
      try {
        const enrollment = await getEnrollment(enrollmentId, controller.signal)
        const list = await getCourseLessons(enrollment.course.id, controller.signal)

        if (controller.signal.aborted) return

        const finished = []

        for (const record of enrollment.progress) {
          if (record.is_completed) {
            finished.push(Number(record.lesson_id))
          }
        }

        let startIndex = firstUnfinishedIndex(list, finished)

        // Open the first lesson for review when every lesson is complete.
        if (startIndex === -1) {
          startIndex = 0
        }

        setCourseStatus(enrollment.status)
        setLessons(list)
        setCompletedIds(finished)
        setCurrentIndex(startIndex)
        setCourse(enrollment.course)
      } catch (error) {
        if (controller.signal.aborted) return

        const status = error.response?.status

        if (status === 401 || status === 419) {
          setErrorKey('validation:myCoursesSignIn')
        } else if (status === 403) {
          setErrorKey('validation:playerAccess')
        } else if (status === 404) {
          setErrorKey('validation:playerNotFound')
        } else {
          setErrorKey('validation:failed')
        }
      }
    }

    loadCourse()

    return () => {
      controller.abort()
    }
  }, [enrollmentId, attempt])

  function retry() {
    setErrorKey('')
    setAttempt(attempt + 1)
  }

  if (errorKey) {
    return (
      <div className="space-y-3">
        <ErrorMessage>{t(errorKey)}</ErrorMessage>
        <Button variant="outline" onClick={retry}>{t('retry')}</Button>
      </div>
    )
  }

  if (!course) {
    return <Loader />
  }

  if (lessons.length === 0) {
    return <EmptyState title={t('noCourseLessons')} />
  }

  const currentLesson = lessons[currentIndex]
  const lessonDone = completedIds.includes(Number(currentLesson.id))
  const courseDone = courseStatus === 'completed' && completedIds.length === lessons.length
  const lastIndex = lessons.length - 1
  let lastUnlockedIndex = firstUnfinishedIndex(lessons, completedIds)

  if (lastUnlockedIndex === -1) {
    lastUnlockedIndex = lastIndex
  }

  async function handleComplete() {
    if (saving || lessonDone) return

    setSaving(true)
    setSaveError('')

    try {
      const saved = await completeLesson(enrollmentId, currentLesson.id)

      // Update the page only after Laravel confirms this lesson was saved.
      const finished = completedIds.concat(Number(currentLesson.id))
      setCompletedIds(finished)
      setCourseStatus(saved.status)

      setJustCompleted(currentLesson.id)

      // Refresh if progress also changed in another tab.
      if (Number(saved.completed_lessons_count) !== finished.length) {
        setAttempt(attempt + 1)
      }

      if (saved.status === 'completed' && finished.length === lessons.length) {
        toast.success(t('courseFinished'))
      } else {
        toast.success(t('lessonSaved'))
      }
    } catch (error) {
      const status = error.response?.status

      if (status === 401 || status === 419) {
        setSaveError('validation:completionSession')
      } else if (status === 403) {
        setSaveError('validation:lessonAccess')
      } else if (status === 404) {
        setSaveError('validation:lessonNotFound')
      } else {
        setSaveError('validation:completionFailed')
      }
    } finally {
      setSaving(false)
    }
  }

  function selectLesson(index) {
    if (saving || index < 0 || index > lastUnlockedIndex) return

    setSaveError('')
    setCurrentIndex(index)
    setLessonsOpen(false)
    playerRef.current.focus({ preventScroll: true })
    playerRef.current.scrollIntoView({ block: 'start' })
  }

  return (
    <div className="course-study space-y-6" data-focus={focusMode}>
      <PageHeader title={<bdi>{course.title}</bdi>} actions={<Button variant="outline" aria-pressed={focusMode}
        onClick={() => setFocusMode(value => !value)}>{t(focusMode ? 'common:ux.exitFocus' : 'common:ux.focusMode')}</Button>} />
      <Link className="inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4" to={'/student/quizzes?courseId=' + course.id}>
        {t('quizCourseLink')}
      </Link>
      <Link className="inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4" to={'/student/my-courses/' + enrollmentId + '/reviews'}>
        {t('courseReviews')}
      </Link>

      {courseDone && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-surface-hover p-4">
          <p role="status" className="flex items-center gap-2 font-semibold text-heading">
            <Trophy size={20} className="text-primary" aria-hidden="true" />
            {t('courseFinished')}
          </p>
          <Link className="font-semibold text-primary underline underline-offset-4" to={coursesPath}>
            {t('backToMyCourses')}
          </Link>
        </div>
      )}

      <div className="course-study-grid">
        <div ref={playerRef} tabIndex={-1} className="min-w-0 scroll-mt-4 rounded-lg">
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
              <span>{t('lessonNumber', { number: currentIndex + 1, total: lessons.length })}</span>
              <span className="inline-flex items-center gap-2">
                <Clock size={16} aria-hidden="true" />
                <bdi dir="ltr">{formatDuration(currentLesson.duration_seconds)}</bdi>
              </span>
            </div>
            <h2 aria-live="polite"><bdi>{currentLesson.title}</bdi></h2>

            <Button variant="outline" className="course-lesson-toggle" aria-expanded={lessonsOpen} aria-controls="course-lesson-outline"
              onClick={() => {
                setLessonsOpen(!lessonsOpen)
                if (!lessonsOpen) requestAnimationFrame(() => lessonOutline.current?.focus())
              }}>{t('common:ux.showLessons')}</Button>
            <LessonVideo
              key={currentLesson.id}
              courseId={course.id}
              enrollmentId={enrollmentId}
              lesson={currentLesson}
            >
              {lessonDone ? (
                <Badge tone="success">{t('lessonCompleted')}</Badge>
              ) : (
                <Button
                  loading={saving}
                  onClick={handleComplete}
                  startIcon={<CircleCheck size={18} aria-hidden="true" />}
                >
                  {t('markLessonComplete')}
                </Button>
              )}
            </LessonVideo>

            {saveError && <ErrorMessage>{t(saveError)}</ErrorMessage>}

            {currentLesson.description && <p className="readable-content" dir="auto">{currentLesson.description}</p>}

            {justCompleted === currentLesson.id && <p role="status" className="font-semibold text-success">{t('lessonCompleted')}</p>}
            <div className="flex flex-wrap justify-between gap-3 border-t border-border pt-4">
              <Button
                variant="outline"
                disabled={saving || currentIndex === 0}
                onClick={() => selectLesson(currentIndex - 1)}
                startIcon={<ChevronLeft size={18} className="rtl:rotate-180" aria-hidden="true" />}
              >
                {t('previous')}
              </Button>

              <Button
                disabled={saving || currentIndex >= lastUnlockedIndex}
                onClick={() => selectLesson(currentIndex + 1)}
                endIcon={<ChevronRight size={18} className="rtl:rotate-180" aria-hidden="true" />}
              >
                {lessons[currentIndex + 1] && lessonDone ? t('common:ux.nextLesson', { title: lessons[currentIndex + 1].title }) : t('next')}
              </Button>
            </div>
          </Card>
        </div>

        <div id="course-lesson-outline" ref={lessonOutline} tabIndex={-1} className="course-lesson-outline" data-open={lessonsOpen}>
        <LessonList
          lessons={lessons}
          completedIds={completedIds}
          currentIndex={currentIndex}
          lastUnlockedIndex={lastUnlockedIndex}
          onSelect={selectLesson}
          saving={saving}
        />
        </div>
      </div>
    </div>
  )
}
