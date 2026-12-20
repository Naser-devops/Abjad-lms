import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import { Plus, Play } from 'lucide-react'
import PageHeader from '../../../../components/common/PageHeader'
import Card from '../../../../components/common/Card'
import Button from '../../../../components/common/Button'
import Badge from '../../../../components/common/Badge'
import Modal from '../../../../components/common/Modal'
import Select from '../../../../components/forms/Select'
import Skeleton from '../../../../components/feedback/Skeleton'
import EmptyState from '../../../../components/feedback/EmptyState'
import ConfirmDialog from '../../../../components/feedback/ConfirmDialog'
import ContentError from '../../ContentError'
import { errorText } from '../../contentApi'
import { clearInstructor } from '../../../auth/instructor/instructorAuthSlice'
import { fetchExerciseData, mutateExercise, leaveExerciseScope } from '../exerciseSlice'
import QuestionForm from '../components/QuestionForm'
import QuestionList from '../components/QuestionList'
import ExercisePreview from '../components/ExercisePreview'
import ExerciseTitleForm from '../components/ExerciseTitleForm'

export default function ExercisesPage() {
  const { id: courseId, lessonId } = useParams()
  const { t } = useTranslation('exercises')
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const scope = courseId + ':' + lessonId
  const state = useSelector(value => value.instructorExercises)
  const [refresh, setRefresh] = useState(0)
  const [selectedId, setSelectedId] = useState('')
  const [titleForm, setTitleForm] = useState(null)
  const [questionForm, setQuestionForm] = useState(null)
  const [confirmation, setConfirmation] = useState(null)
  const [preview, setPreview] = useState(false)
  const current = state.scope === scope
  const groups = current ? state.data?.groups ?? [] : []
  const group = groups.find(item => String(item.id) === selectedId) ?? groups[0]
  const questions = [...(group?.questions ?? [])].sort((a, b) => a.sort_order - b.sort_order)
  const busy = current && state.mutationStatus === 'loading'
  const draft = group?.status === 'draft'
  const previewReady = questions.length > 0 && questions.every(question => {
    const answer = question.correct_answer?.value
    const options = question.options
    return question.question_type === 'true_false' ? ['true', 'false'].includes(answer) :
      question.question_type === 'mcq' && Array.isArray(options) && options.length >= 2 &&
      new Set(options).size === options.length && options.every(option => typeof option === 'string' && option.trim()) && options.includes(answer)
  })
  const back = () => navigate('/instructor/courses/' + courseId + '?tab=lessons')

  useEffect(() => {
    const request = dispatch(fetchExerciseData({ courseId, lessonId, scope }))
    return () => { request.abort(); dispatch(leaveExerciseScope(scope)) }
  }, [courseId, lessonId, scope, refresh, dispatch])

  async function save(args, success) {
    try {
      const result = await dispatch(mutateExercise({ courseId, scope, quizId: group?.id, ...args })).unwrap()
      toast.success(t(success))
      setRefresh(v => v + 1)
      return result
    } catch (error) {
      if (error.status === 401) dispatch(clearInstructor())
      if (!error.cancelled && error.name !== 'ConditionError') toast.error(error.status === 409 ? t('protected') : errorText(t, error))
      throw error
    }
  }

  async function saveTitle(title) {
    if (!group && titleForm === 'create') {
      const result = await save({ operation: 'create', data: { title, type: 'exercise', lesson_id: Number(lessonId),
        passing_score: null, max_attempts: null, time_limit_minutes: null } }, 'created')
      setSelectedId(String(result.id))
    } else await save({ operation: 'update', data: { title } }, 'updated')
    setTitleForm(null)
  }

  async function saveQuestion(data) {
    await save({ operation: questionForm.id ? 'editQuestion' : 'addQuestion', questionId: questionForm.id, data }, 'questionSaved')
  }

  async function confirm() {
    try {
      await save(confirmation.args, confirmation.success)
      setConfirmation(null)
    } catch { /* Keep the dialog open so the instructor can review the error. */ }
  }

  async function move(index, direction) {
    const ids = questions.map(question => question.id)
    const next = index + direction
    if (busy || !draft || next < 0 || next >= ids.length) return
    const moved = ids[index]
    ids[index] = ids[next]
    ids[next] = moved
    try { await save({ operation: 'reorder', data: { ids } }, 'reordered') }
    catch { /* Error toast is shown by save(). */ }
  }

  return <div className="space-y-6">
    <PageHeader title={t('title')} description={current ? state.data?.lesson?.title : undefined}
      actions={<Button variant="outline" disabled={busy} onClick={back}>{t('lessons:back')}</Button>} />
    {!current || ['idle', 'loading'].includes(state.status) ? <Card><Skeleton lines={5} /></Card> :
      state.error ? <Card><ContentError error={state.error} onRetry={() => setRefresh(v => v + 1)} /></Card> :
      !group ? <Card><EmptyState title={t('empty')} description={t('emptyHint')} action={
        <Button startIcon={<Plus size={18} />} onClick={() => setTitleForm('create')} disabled={busy}>{t('create')}</Button>
      } /></Card> : <>
        {groups.length > 1 && <Card className="space-y-2">
          <p className="text-warning">{t('multipleGroups')}</p>
          <Select label={t('groupTitle')} disabled={busy} value={String(group.id)} onChange={e => setSelectedId(e.target.value)}
            options={groups.map(item => ({ value: String(item.id), label: item.title }))} />
        </Card>}
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 dir="auto">{group.title}</h2>
            <Badge tone={draft ? 'warning' : 'success'}>{t('common:' + group.status)}</Badge>
          </div>
          <p className="text-sm text-muted">{group.max_attempts == null ? t('unlimited') : t('attemptLimit', { count: group.max_attempts })} · {t('count', { count: questions.length })}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={busy} onClick={() => setTitleForm('edit')}>{t('common:edit')}</Button>
            <Button variant="secondary" disabled={!previewReady || busy} startIcon={<Play size={18} />} onClick={() => setPreview(true)}>{t('preview')}</Button>
            <Button disabled={busy || (draft && !previewReady)} onClick={() => setConfirmation({
              args: { operation: 'update', data: { status: draft ? 'published' : 'draft' } },
              message: t(draft ? 'confirmPublish' : 'confirmDraft'), success: draft ? 'published' : 'drafted',
            })}>{t(draft ? 'publish' : 'draft')}</Button>
            <Button variant="danger" disabled={busy} onClick={() => setConfirmation({
              args: { operation: 'delete' }, message: t('confirmDelete'), success: 'deleted',
            })}>{t('common:remove')}</Button>
          </div>
          {draft && !previewReady && <p className="text-sm text-muted">{t('publishHint')}</p>}
          {!draft && <p className="text-sm text-muted">{t('draftHint')}</p>}
        </Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl">{t('questions')}</h2>
          {draft && <Button startIcon={<Plus size={18} />} onClick={() => setQuestionForm({})} disabled={busy}>{t('addQuestion')}</Button>}
        </div>
        <QuestionList questions={questions} draft={draft} busy={busy} onMove={move} onEdit={setQuestionForm}
          onDelete={question => setConfirmation({ args: { operation: 'deleteQuestion', questionId: question.id },
            message: t('confirmQuestionDelete'), success: 'questionDeleted' })} />
      </>}
    <Modal title={t(titleForm === 'create' ? 'create' : 'editGroup')} open={!!titleForm} onClose={() => !busy && setTitleForm(null)}>
      {titleForm && <ExerciseTitleForm group={titleForm === 'edit' ? group : null} busy={busy} onSave={saveTitle} onCancel={() => setTitleForm(null)} />}
    </Modal>
    <Modal title={t(questionForm?.id ? 'editQuestion' : 'addQuestion')} open={!!questionForm} onClose={() => !busy && setQuestionForm(null)} size="lg">
      {questionForm && <QuestionForm key={questionForm.id ?? 'new'} draftScope={'exercise:' + courseId + ':' + lessonId + ':' + (questionForm.id ?? 'new')} question={questionForm.id ? questionForm : null}
        busy={busy} onSave={saveQuestion} onSaved={() => setQuestionForm(null)} onCancel={() => setQuestionForm(null)} />}
    </Modal>
    <Modal title={t('preview')} open={preview} onClose={() => setPreview(false)}>
      {preview && previewReady && <ExercisePreview questions={questions} />}
    </Modal>
    <ConfirmDialog title={t('management:confirmAction')} open={!!confirmation} busy={busy}
      confirmVariant={confirmation?.args.operation === 'update' ? 'primary' : 'danger'}
      onClose={() => !busy && setConfirmation(null)} onConfirm={confirm}>{confirmation?.message}</ConfirmDialog>
  </div>
}
