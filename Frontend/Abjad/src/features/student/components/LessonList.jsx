import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { CircleCheck, CirclePlay, LockKeyhole } from 'lucide-react'
import Card from '../../../components/common/Card'
import ProgressBar from '../../../components/common/ProgressBar'
import formatDuration from '../../../utils/formatDuration'

export default function LessonList({
  lessons, completedIds, currentIndex, lastUnlockedIndex, onSelect, saving,
}) {
  const { t } = useTranslation()
  const listRef = useRef(null)
  let percentage = Math.round((completedIds.length / lessons.length) * 100)

  if (percentage === 100 && completedIds.length < lessons.length) {
    percentage = 99
  }

  // Keep the current lesson visible even in a long list.
  useEffect(() => {
    const list = listRef.current
    const selected = list.children[currentIndex]

    if (selected) {
      list.scrollTop = selected.offsetTop - (list.clientHeight - selected.offsetHeight) / 2
    }
  }, [currentIndex])

  return (
    <Card title={t('courseLessons')} className="space-y-4">
      <div className="space-y-2">
        <p className="flex flex-wrap justify-between gap-2 text-sm">
          <span>{t('completedLessons')}</span>
          <bdi dir="ltr" className="font-semibold tabular-nums">
            {completedIds.length} / {lessons.length} · {percentage}%
          </bdi>
        </p>
        <ProgressBar
          label={t('progress')}
          aria-valuetext={percentage + '%'}
          value={completedIds.length}
          max={lessons.length}
        />
      </div>

      <ol ref={listRef} className="relative max-h-[60vh] space-y-2 overflow-y-auto p-1">
        {lessons.map(function (lesson, index) {
          const current = index === currentIndex
          const locked = index > lastUnlockedIndex
          const completed = completedIds.includes(Number(lesson.id))

          return (
            <li key={lesson.id}>
              <button
                type="button"
                disabled={locked || saving}
                aria-current={current ? 'step' : undefined}
                onClick={() => onSelect(index)}
                className="flex w-full items-start gap-3 rounded-md border border-transparent p-3 text-start
                  enabled:hover:bg-surface-hover disabled:text-muted
                  aria-[current=step]:border-primary aria-[current=step]:bg-surface-hover"
              >
                {locked && <LockKeyhole size={18} className="mt-1" aria-hidden="true" />}
                {!locked && completed && (
                  <CircleCheck size={18} className="mt-1 text-success" aria-hidden="true" />
                )}
                {!locked && !completed && (
                  <CirclePlay size={18} className="mt-1 text-primary" aria-hidden="true" />
                )}

                <span className="grid min-w-0 gap-1">
                  <span className="font-medium">
                    <span className="me-1 tabular-nums">{index + 1}.</span>
                    <bdi>{lesson.title}</bdi>
                  </span>
                  <span className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
                    <bdi dir="ltr" className="tabular-nums">
                      {formatDuration(lesson.duration_seconds)}
                    </bdi>
                    {current && <span className="font-semibold text-primary">{t('currentLesson')}</span>}
                    {completed && <span className="text-success">{t('lessonCompleted')}</span>}
                    {locked && <span>{t('lessonLocked')}</span>}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>

      {lastUnlockedIndex < lessons.length - 1 && (
        <p className="text-sm text-muted">
          {t('unlockNextLesson', { number: lastUnlockedIndex + 1 })}
        </p>
      )}
    </Card>
  )
}
