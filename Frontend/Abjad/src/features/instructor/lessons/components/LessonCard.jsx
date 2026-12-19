import { useTranslation } from 'react-i18next'
import { ArrowUp, ArrowDown, Play, Pencil, Trash2, ListChecks } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Button from '../../../../components/common/Button'
import Card from '../../../../components/common/Card'
import ContentImage from '../../ContentImage'
import formatDuration from '../../../../utils/formatDuration'
import { savedVideoId } from '../youtube'

export default function LessonCard({ lesson, courseId, first, last, busy, onMove, onDelete, onPreview }) {
  const { t, i18n } = useTranslation('lessons')
  const navigate = useNavigate()
  const id = savedVideoId(lesson)
  const path = '/instructor/courses/' + courseId + '/lessons/' + lesson.id

  return <Card className="grid gap-4 sm:grid-cols-[minmax(0,160px)_minmax(0,1fr)]">
    <ContentImage className="aspect-video w-full" src={id ? 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg' : null} />
    <div className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xl" dir="auto">{lesson.sort_order}. {lesson.title}</h3>
        <span className="text-sm text-muted tabular-nums" dir="ltr">{formatDuration(lesson.duration_seconds, i18n.language)}</span>
      </div>
      <p dir="auto" className="whitespace-pre-wrap text-sm text-muted">{lesson.description || '—'}</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="icon" aria-label={t('up')} disabled={first || busy} onClick={() => onMove(-1)} startIcon={<ArrowUp size={18} />} />
        <Button variant="outline" size="icon" aria-label={t('down')} disabled={last || busy} onClick={() => onMove(1)} startIcon={<ArrowDown size={18} />} />
        <Button variant="ghost" disabled={!id || busy} onClick={onPreview} startIcon={<Play size={18} />}>{t('preview')}</Button>
        <Button variant="ghost" disabled={busy} onClick={() => navigate(path + '/edit')} startIcon={<Pencil size={18} />}>{t('common:edit')}</Button>
        <Button variant="secondary" disabled={busy} onClick={() => navigate(path + '/exercises')} startIcon={<ListChecks size={18} />}>{t('exercises')}</Button>
        <Button variant="outline" disabled={busy} onClick={() => navigate('/instructor/quizzes?course_id=' + courseId + '&lesson_id=' + lesson.id)}>{t('instructorManagement:lessonQuiz')}</Button>
        <Button variant="ghost" className="text-error" disabled={busy} onClick={onDelete} startIcon={<Trash2 size={18} />}>{t('common:remove')}</Button>
      </div>
    </div>
  </Card>
}
