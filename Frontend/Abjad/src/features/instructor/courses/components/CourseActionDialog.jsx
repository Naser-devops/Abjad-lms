import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import ConfirmDialog from '../../../../components/feedback/ConfirmDialog'
import { mutateCourse } from '../courseSlice'
import { clearInstructor } from '../../../auth/instructor/instructorAuthSlice'
import { errorText } from '../../contentApi'

export default function CourseActionDialog({ confirmation, onClose, onSuccess }) {
  const { t } = useTranslation('courses')
  const dispatch = useDispatch()
  const busy = useSelector(state => state.instructorCourses.mutationStatus === 'loading')
  const action = confirmation?.action
  const confirmLabel = action === 'delete' ? t('common:remove') : action && t(action)
  async function confirm() {
    if (!confirmation || busy) return
    const toastId = 'instructor-course-action'
    toast.dismiss(toastId)
    try {
      await dispatch(mutateCourse({ id: confirmation.course.id, operation: action })).unwrap()
      toast.success(t(action + 'Success'), { id: toastId })
      onSuccess(action)
      onClose()
    } catch (error) {
      if (error.status === 401) dispatch(clearInstructor())
      if (error.cancelled || error.name === 'ConditionError') return
      const message = action === 'publish' && error.status === 409
        ? t('publishNeedsLesson')
        : errorText(t, error, action === 'delete' ? 'courseConflict' : 'conflict')
      toast.error(message, { id: toastId })
    }
  }
  return <ConfirmDialog open={!!confirmation} title={t('management:confirmAction')} busy={busy}
    verifyText={action === 'delete' ? confirmation.course.id : undefined} confirmLabel={confirmLabel} confirmVariant={action === 'delete' ? 'danger' : 'primary'}
    onClose={() => !busy && onClose()} onConfirm={confirm}>
    {confirmation && <>
      <p>{t('confirm_' + confirmation.action, { title: confirmation.course.title })}</p>
      <p className="mt-2 text-muted">{t('common:ux.courseAction_' + action)}</p>
    </>}
  </ConfirmDialog>
}
