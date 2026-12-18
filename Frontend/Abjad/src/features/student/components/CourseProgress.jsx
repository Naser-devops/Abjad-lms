import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import api from '../../../api/axios'
import Button from '../../../components/common/Button'
import ProgressBar from '../../../components/common/ProgressBar'
import Skeleton from '../../../components/feedback/Skeleton'

export default function CourseProgress({ course, completedLessons }) {
  const { t } = useTranslation()
  const [totalLessons, setTotalLessons] = useState(null)
  const [hasError, setHasError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadLessonCount() {
      try {
        // Laravel includes the full count even when we request just one lesson.
        const response = await api.get('/api/courses/' + course.id + '/lessons', {
          params: { per_page: 1 },
          signal: controller.signal,
        })

        const total = response.data.data.total

        if (!Number.isInteger(total) || total < completedLessons || total < 0) {
          setHasError(true)
          return
        }

        setTotalLessons(total)
      } catch {
        if (!controller.signal.aborted) {
          setHasError(true)
        }
      }
    }

    loadLessonCount()

    return () => {
      controller.abort()
    }
  }, [course.id, completedLessons, attempt])

  function retry() {
    setTotalLessons(null)
    setHasError(false)
    setAttempt(attempt + 1)
  }

  if (hasError) {
    return (
      <div className="space-y-2">
        <p>{t('completedLessons')} <bdi>{completedLessons}</bdi></p>
        <p role="status" className="text-muted">{t('courseProgressUnavailable')}</p>
        <Button variant="outline" size="sm" onClick={retry}>
          {t('retry')}
        </Button>
      </div>
    )
  }

  if (totalLessons === null) {
    return <Skeleton lines={2} />
  }

  if (totalLessons === 0) {
    return <p className="text-muted">{t('noCourseLessons')}</p>
  }

  let percentage = Math.round((completedLessons / totalLessons) * 100)

  // Reserve 100% for students who finished every lesson.
  if (percentage === 100 && completedLessons < totalLessons) {
    percentage = 99
  }

  return (
    <div className="grid gap-2">
      <p className="flex flex-wrap justify-between gap-2">
        <span className="text-muted">{t('completedLessons')}</span>
        <bdi dir="ltr" className="tabular-nums">{completedLessons} / {totalLessons}</bdi>
      </p>

      <div className="flex items-center gap-3">
        <ProgressBar
          label={t('progress') + ' – ' + course.title}
          value={completedLessons}
          max={totalLessons}
          className="min-w-0 flex-1"
        />
        <bdi dir="ltr" className="font-semibold tabular-nums text-primary">
          {percentage}%
        </bdi>
      </div>
    </div>
  )
}
