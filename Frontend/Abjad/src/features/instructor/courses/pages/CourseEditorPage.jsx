import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import PageHeader from '../../../../components/common/PageHeader'
import Button from '../../../../components/common/Button'
import Skeleton from '../../../../components/feedback/Skeleton'
import Card from '../../../../components/common/Card'
import CourseForm from '../components/CourseForm'
import ContentError from '../../ContentError'
import { errorText } from '../../contentApi'
import { fetchCourse, fetchCourseOptions, mutateCourse } from '../courseSlice'
import { clearInstructor } from '../../../auth/instructor/instructorAuthSlice'

export default function CourseEditorPage({ editing = false }) {
  const { id } = useParams()
  const { t } = useTranslation('courses')
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { selected, detailError, detailStatus, options, optionsError, optionsStatus, mutationStatus } = useSelector(state => state.instructorCourses)

  useEffect(() => {
    const request = dispatch(fetchCourseOptions())
    return () => request.abort()
  }, [dispatch])
  useEffect(() => {
    if (!editing) return
    const request = dispatch(fetchCourse(id))
    return () => request.abort()
  }, [dispatch, editing, id])

  const ready = optionsStatus === 'succeeded' && (!editing || (detailStatus === 'succeeded' && String(selected?.id) === id))
  const returnTo = editing ? '/instructor/courses/' + id : '/instructor/courses'
  async function save(data) {
    try {
      const course = await dispatch(mutateCourse({ id: editing ? id : undefined, data })).unwrap()
      toast.success(t(editing ? 'updated' : 'created'))
      navigate('/instructor/courses/' + course.id, { replace: true })
    } catch (error) {
      if (error.status === 401) dispatch(clearInstructor())
      if (!error.cancelled && error.name !== 'ConditionError') toast.error(errorText(t, error, 'courseConflict'))
      throw error
    }
  }

  function retry() {
    dispatch(fetchCourseOptions())
    if (editing) dispatch(fetchCourse(id))
  }

  return <div className="space-y-6">
    <PageHeader title={t(editing ? 'edit' : 'create')} actions={
      <Button variant="outline" onClick={() => navigate(returnTo)}>{t('back')}</Button>
    } />
    {optionsError || (editing && detailError) ? <Card><ContentError error={optionsError || detailError} onRetry={retry} /></Card> :
      ready ? <CourseForm key={editing ? id : 'new'} course={editing ? selected : null} options={options}
        onSave={save} onCancel={() => navigate(returnTo)} busy={mutationStatus === 'loading'} /> :
        <Card><Skeleton lines={6} /></Card>}
  </div>
}
