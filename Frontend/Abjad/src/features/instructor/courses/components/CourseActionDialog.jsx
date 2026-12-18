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
  async function confirm() {
    try {
      await dispatch(mutateCourse({ id: confirmation.course.id, operation: confirmation.action })).unwrap()
      toast.success(t(confirmation.action + 'Success'))
      onSuccess(confirmation.action)
      onClose()
    } catch (error) {
      if (error.status === 401) dispatch(clearInstructor())
      if (!error.cancelled && error.name !== 'ConditionError') toast.error(errorText(t, error, 'courseConflict'))
    }
  }
  return <ConfirmDialog open={!!confirmation} title={t('management:confirmAction')} busy={busy}
    onClose={() => !busy && onClose()} onConfirm={confirm}>
    {confirmation && <p>{t('confirm_' + confirmation.action, { title: confirmation.course.title })}</p>}
  </ConfirmDialog>
}
