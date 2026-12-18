import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Plus, BookOpen } from 'lucide-react'
import toast from 'react-hot-toast'
import Button from '../../../../components/common/Button'
import Card from '../../../../components/common/Card'
import Modal from '../../../../components/common/Modal'
import Skeleton from '../../../../components/feedback/Skeleton'
import EmptyState from '../../../../components/feedback/EmptyState'
import ConfirmDialog from '../../../../components/feedback/ConfirmDialog'
import ContentError from '../../ContentError'
import { errorText } from '../../contentApi'
import { clearInstructor } from '../../../auth/instructor/instructorAuthSlice'
import { fetchLessonData, mutateLesson, leaveLessonScope } from '../lessonSlice'
import LessonCard from './LessonCard'
import YouTubePlayer from './YouTubePlayer'
import { savedVideoId } from '../youtube'

export default function LessonList({ courseId, onChanged }) {
  const { t } = useTranslation('lessons')
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const scope = String(courseId) + ':list'
  const state = useSelector(value => value.instructorLessons)
  const [refresh, setRefresh] = useState(0)
  const [deleting, setDeleting] = useState(null)
  const [preview, setPreview] = useState(null)
  const current = state.scope === scope
  const busy = current && state.mutationStatus === 'loading'
  const lessons = current && Array.isArray(state.data) ? [...state.data].sort((a, b) => a.sort_order - b.sort_order) : []

  useEffect(() => {
    const request = dispatch(fetchLessonData({ courseId, scope }))
    return () => { request.abort(); dispatch(leaveLessonScope(scope)) }
  }, [courseId, scope, refresh, dispatch])

  async function mutate(args, success) {
    try {
      await dispatch(mutateLesson({ courseId, scope, ...args })).unwrap()
      toast.success(t(success))
      setDeleting(null)
      if (args.operation === 'delete') onChanged?.()
      else setRefresh(v => v + 1)
    } catch (error) {
      if (error.status === 401) dispatch(clearInstructor())
      if (!error.cancelled && error.name !== 'ConditionError') toast.error(error.status === 409 ? t('protected') : errorText(t, error))
    }
  }

  function move(index, direction) {
    const ids = lessons.map(lesson => lesson.id)
    const next = index + direction
    if (busy || next < 0 || next >= ids.length) return
    const moved = ids[index]
    ids[index] = ids[next]
    ids[next] = moved
    mutate({ operation: 'reorder', data: { ids } }, 'reordered')
  }

  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-xl">{t('title')}</h2>
      <Button startIcon={<Plus size={18} />} disabled={busy} onClick={() => navigate('/instructor/courses/' + courseId + '/lessons/create')}>{t('add')}</Button>
    </div>
    {!current || ['idle', 'loading'].includes(state.status) ? <Card><Skeleton lines={5} /></Card> :
      state.error ? <Card><ContentError error={state.error} onRetry={() => setRefresh(v => v + 1)} /></Card> :
      lessons.length ? lessons.map((lesson, index) => <LessonCard key={lesson.id} lesson={lesson} courseId={courseId}
        first={index === 0} last={index === lessons.length - 1} busy={busy}
        onMove={direction => move(index, direction)} onDelete={() => setDeleting(lesson)} onPreview={() => setPreview(lesson)} />) :
      <Card><EmptyState icon={<BookOpen />} title={t('empty')} description={t('emptyHint')} /></Card>}
    <ConfirmDialog title={t('deleteTitle')} open={!!deleting} busy={busy} onClose={() => !busy && setDeleting(null)}
      onConfirm={() => mutate({ operation: 'delete', lessonId: deleting.id }, 'deleted')}>
      {deleting && t('confirmDelete', { title: deleting.title })}
    </ConfirmDialog>
    <Modal title={preview?.title ?? t('preview')} open={!!preview} onClose={() => setPreview(null)} size="lg">
      {preview && <YouTubePlayer key={preview.id} videoId={savedVideoId(preview)} />}
    </Modal>
  </div>
}
