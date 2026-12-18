import { useTranslation } from 'react-i18next'
import ProgressBar from '../../../components/common/ProgressBar'

export default function CourseProgress({ course, completedLessons }) {
  const { t } = useTranslation()
  const totalLessons = Number(course.lessons_count)
  if (!Number.isInteger(totalLessons) || totalLessons < completedLessons || totalLessons < 0) {
    return <p role="status" className="text-muted">{t('completedLessons')} <bdi>{completedLessons}</bdi> · {t('courseProgressUnavailable')}</p>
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
