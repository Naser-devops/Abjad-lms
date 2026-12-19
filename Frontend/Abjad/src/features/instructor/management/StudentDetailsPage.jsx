import { useState } from 'react'
import Select from '../../../components/forms/Select'
import ConfirmDialog from '../../../components/feedback/ConfirmDialog'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../components/common/PageHeader'
import Button from '../../../components/common/Button'
import Card from '../../../components/common/Card'
import StatCard from '../../../components/common/StatCard'
import DataTable from '../../../components/tables/DataTable'
import Badge from '../../../components/common/Badge'
import useInstructorResource from './useInstructorResource'
import ManagementState from './ManagementState'
import formatDate from '../../../utils/formatDate'

export default function StudentDetailsPage() {
  const { studentId } = useParams()
  const navigate = useNavigate()
  const { t, i18n } = useTranslation('instructorManagement')
  const resource = useInstructorResource('studentDetail', '/api/instructor/students/' + studentId)
  const data = resource.data
  const available = useInstructorResource('enrollmentOptions', '/api/instructor/courses', { status: 'published' }, 'all')
  const [courseId, setCourseId] = useState('')
  const [removal, setRemoval] = useState(null)
  const options = (available.data ?? []).filter(course => !data?.courses.some(row => row.course_id === course.id))
  async function enroll() {
    try { await resource.mutate('post', '/api/instructor/courses/' + courseId + '/enrollments', { student_id: Number(studentId) }); setCourseId('') } catch { /* Server feedback is shown. */ }
  }
  async function remove() {
    try { await resource.mutate('delete', '/api/instructor/courses/' + removal.course_id + '/enrollments/' + removal.id, undefined, data.courses.length > 1); setRemoval(null); if (data.courses.length === 1) navigate('/instructor/students') } catch { /* Keep confirmation open. */ }
  }
  const date = value => value ? formatDate(value, { dateStyle: 'medium' }, i18n.language) : '—'
  return <div className="space-y-6">
    <PageHeader title={data?.student?.name ?? t('studentDetails')} actions={<Button variant="outline" onClick={() => navigate('/instructor/students')}>{t('back')}</Button>} />
    <ManagementState resource={resource}>
      {data && <>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <StatCard label={t('courses')} value={data.courses.length} />
          <StatCard label={t('completedLessons')} value={data.student.completed_lessons} />
          <StatCard label={t('averageScore')} value={data.student.average_score == null ? '—' : data.student.average_score + '%'} />
        </div>
        <Card title={t('courses')} className="space-y-4">
          <div className="flex flex-wrap items-end gap-3"><Select label={t('course')} value={courseId} disabled={available.loading || !!available.error} options={[{value:'',label:t('choose')},...options.map(c=>({value:String(c.id),label:c.title}))]} onChange={e=>setCourseId(e.target.value)}/><Button loading={resource.busy} disabled={!courseId} onClick={enroll}>{t('enroll')}</Button></div>
          {available.error && <ManagementState resource={available} />}
          <DataTable label={t('courses')} rows={data.courses} columns={[
            { key: 'course', label: t('course'), render: value => <span dir="auto">{value?.title}</span> },
            { key: 'status', label: t('common:status'), render: value => <Badge>{t(value, { defaultValue: value })}</Badge> },
            { key: 'completion_percentage', label: t('progress'), render: value => value + '%' },
            { key: 'enrolled_at', label: t('enrolledAt'), render: date },
            { key: 'id', label: t('common:actions'), render: (_,row)=><Button variant="danger" disabled={resource.busy || row.status !== 'active' || Number(row.completion_percentage)>0} onClick={()=>setRemoval(row)}>{t('removeEnrollment')}</Button> },
          ]} />
        </Card>
        <Card title={t('lessonProgress')}>
          <DataTable label={t('lessonProgress')} rows={data.progress} columns={[
            { key: 'lesson_id', label: t('lessonId') },
            { key: 'enrollment_id', label: t('enrollmentId') },
            { key: 'watched_seconds', label: t('watchSeconds') },
            { key: 'is_completed', label: t('common:status'), render: value => <Badge tone={Number(value) ? 'success' : 'neutral'}>{t(Number(value) ? 'completed' : 'inProgress')}</Badge> },
            { key: 'completed_at', label: t('completed'), render: date },
          ]} />
        </Card>
        <Card title={t('attempts')}>
          <div className="mb-3"><Button variant="outline" onClick={()=>navigate('/instructor/quizzes?student_id=' + studentId)}>{t('manageGrades')}</Button></div>
          <DataTable label={t('attempts')} rows={data.results} rowKey={row => row.quiz_id + ':' + row.attempt_number} columns={[
            { key: 'quiz_id', label: t('quizId') },
            { key: 'attempt_number', label: t('attempt') },
            { key: 'score', label: t('score'), render: value => value == null ? '—' : value + '%' },
            { key: 'is_passed', label: t('result'), render: value => value == null ? '—' : <Badge tone={value ? 'success' : 'error'}>{t(value ? 'passed' : 'failed')}</Badge> },
            { key: 'submitted_at', label: t('submitted'), render: date },
          ]} />
        </Card>
      </>}
    </ManagementState>
    <ConfirmDialog open={!!removal} title={t('removeEnrollment')} busy={resource.busy} onConfirm={remove} onClose={()=>!resource.busy&&setRemoval(null)}>{t('confirmEnrollmentRemoval')}</ConfirmDialog>
  </div>
}
