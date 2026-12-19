import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../components/common/PageHeader'
import Card from '../../../components/common/Card'
import Button from '../../../components/common/Button'
import Modal from '../../../components/common/Modal'
import Input from '../../../components/forms/Input'
import Select from '../../../components/forms/Select'
import DataTable from '../../../components/tables/DataTable'
import Badge from '../../../components/common/Badge'
import ManagementState from './ManagementState'
import useInstructorResource from './useInstructorResource'

export default function QuizzesPage() {
  const { t } = useTranslation('instructorManagement')
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [course, setCourse] = useState(params.get('course_id') ?? '')
  const [search, setSearch] = useState('')
  const [type, setType] = useState(params.has('lesson_id') ? 'lesson' : '')
  const [status, setStatus] = useState('')
  const [form, setForm] = useState(null)
  const resource = useInstructorResource('quizCatalog', '/api/instructor/courses', {}, 'quizzes')
  const courses = resource.data?.courses ?? []
  const quizzes = resource.data?.quizzes ?? []
  const lessons = useInstructorResource('quizLessons', form?.course ? '/api/instructor/courses/' + form.course + '/lessons' : null)
  const options = courses.map(c => ({ value: String(c.id), label: c.title }))
  const types = ['lesson','course'].map(value => ({ value, label: t(value + 'Quiz') }))
  const duplicate = form && quizzes.some(q => String(q.course.id) === form.course && q.type === form.type && (q.type === 'course' || String(q.lesson_id) === form.lesson))
  const rows = quizzes.filter(q => (!course || String(q.course.id) === course) && (!type || q.type === type) && (!status || q.status === status) && q.title.toLowerCase().includes(search.toLowerCase()))
  async function create(event) {
    event.preventDefault()
    if (duplicate || !form.title.trim()) return
    try {
      const created = await resource.mutate('post', '/api/instructor/courses/' + form.course + '/quizzes', {
        title: form.title.trim(), type: form.type, ...(form.type === 'lesson' ? { lesson_id: Number(form.lesson) } : {}), passing_score: 80,
      }, false)
      navigate('/instructor/quizzes/' + form.course + '/' + created.id)
    } catch { /* Keep the form open for correction. */ }
  }
  return <div className="space-y-5">
    <PageHeader title={t('quizzes')} actions={<Button disabled={resource.loading || !!resource.error} onClick={() => setForm({course, type: type || 'course', lesson: params.get('lesson_id') ?? '', title: ''})}>{t('createQuiz')}</Button>} />
    <Card className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Input label={t('search')} value={search} onChange={e => setSearch(e.target.value)} />
      <Select label={t('course')} options={[{value:'',label:t('all')},...options]} value={course} onChange={e => setCourse(e.target.value)} />
      <Select label={t('type')} options={[{value:'',label:t('all')},...types]} value={type} onChange={e => setType(e.target.value)} />
      <Select label={t('common:status')} options={[{value:'',label:t('all')},...['draft','published'].map(value => ({value,label:t('common:'+value)}))]} value={status} onChange={e => setStatus(e.target.value)} />
    </Card>
    <ManagementState resource={resource}><Card><DataTable label={t('quizzes')} rows={rows} rowKey={q => q.id} columns={[
      {key:'title',label:t('title')},{key:'course',label:t('course'),render:c => c.title},{key:'type',label:t('type'),render:v=>t(v+'Quiz')},
      {key:'status',label:t('common:status'),render:v=><Badge>{t('common:'+v)}</Badge>},
      {key:'id',label:t('common:actions'),render:(_,q)=><Button variant="outline" onClick={()=>navigate('/instructor/quizzes/'+q.course.id+'/'+q.id+(params.has('student_id')?'?student_id='+params.get('student_id'):''))}>{t('view')}</Button>},
    ]} /></Card></ManagementState>
    <Modal open={!!form} title={t('createQuiz')} onClose={()=>!resource.busy&&setForm(null)}>
      {form && <form onSubmit={create} className="space-y-4">
        <Input required label={t('title')} maxLength={255} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} />
        <Select required label={t('course')} value={form.course} options={[{value:'',label:t('choose')},...options]} onChange={e=>setForm({...form,course:e.target.value,lesson:''})} />
        <Select label={t('type')} value={form.type} options={types} onChange={e=>setForm({...form,type:e.target.value})} />
        {form.type==='lesson' && <><Select required label={t('lesson')} value={form.lesson} disabled={lessons.loading||!!lessons.error} options={[{value:'',label:t('choose')},...(lessons.data??[]).map(l=>({value:String(l.id),label:l.title}))]} onChange={e=>setForm({...form,lesson:e.target.value})}/>
          {lessons.loading&&<p>{t('common:loading')}</p>}{lessons.error&&<ManagementState resource={lessons}/>}</>}
        {duplicate&&<p className="text-error">{t('duplicateQuiz')}</p>}
        <p className="text-muted">{t('quizRules',{count:form.type==='lesson'?5:10})}</p>
        <Button type="submit" disabled={!form.course||!form.title.trim()||!!duplicate||(form.type==='lesson'&&(!form.lesson||lessons.loading||!!lessons.error))} loading={resource.busy}>{t('common:save')}</Button>
      </form>}
    </Modal>
  </div>
}
