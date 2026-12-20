import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import PageHeader from '../../../../components/common/PageHeader'
import Button from '../../../../components/common/Button'
import Card from '../../../../components/common/Card'
import Skeleton from '../../../../components/feedback/Skeleton'
import ContentError from '../../ContentError'
import { errorText } from '../../contentApi'
import { clearInstructor } from '../../../auth/instructor/instructorAuthSlice'
import { fetchLessonData, mutateLesson, leaveLessonScope } from '../lessonSlice'
import LessonForm from '../components/LessonForm'

export default function LessonEditorPage({ editing = false }) {
  const { id: courseId, lessonId } = useParams()
  const { t } = useTranslation('lessons')
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const scope = courseId + ':' + (editing ? lessonId : 'create')
  const state = useSelector(value => value.instructorLessons)
  const [refresh, setRefresh] = useState(0)
  const back = () => navigate('/instructor/courses/' + courseId + '?tab=lessons')

  useEffect(() => {
    const request = dispatch(fetchLessonData({ courseId, lessonId: editing ? lessonId : undefined, scope }))
    return () => { request.abort(); dispatch(leaveLessonScope(scope)) }
  }, [courseId, lessonId, editing, scope, refresh, dispatch])

  async function save(data) {
    try {
      await dispatch(mutateLesson({ courseId, lessonId: editing ? lessonId : undefined, scope, data })).unwrap()
      toast.success(t(editing ? 'updated' : 'created'))
    } catch (error) {
      if (error.status === 401) dispatch(clearInstructor())
      if (!error.cancelled && error.name !== 'ConditionError') toast.error(errorText(t, error))
      throw error
    }
  }

  const current = state.scope === scope
  const busy = current && state.mutationStatus === 'loading'
  return <div className="space-y-6">
    <PageHeader title={t(editing ? 'edit' : 'add')} actions={<Button variant="outline" disabled={busy} onClick={back}>{t('back')}</Button>} />
    {!current || ['idle', 'loading'].includes(state.status) ? <Card><Skeleton lines={5} /></Card> :
      state.error ? <Card><ContentError error={state.error} onRetry={() => setRefresh(v => v + 1)} /></Card> :
      <LessonForm key={scope} lesson={editing ? state.data : null} busy={busy} draftScope={scope} onSave={save} onSaved={back} onCancel={back} />}
  </div>
}
