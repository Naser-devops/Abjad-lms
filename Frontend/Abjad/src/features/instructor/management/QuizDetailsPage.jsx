import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../components/common/PageHeader'
import Button from '../../../components/common/Button'
import Card from '../../../components/common/Card'
import Badge from '../../../components/common/Badge'
import Modal from '../../../components/common/Modal'
import Input from '../../../components/forms/Input'
import Textarea from '../../../components/forms/Textarea'
import ConfirmDialog from '../../../components/feedback/ConfirmDialog'
import DataTable from '../../../components/tables/DataTable'
import Pagination from '../../../components/tables/Pagination'
import QuestionForm from '../exercises/components/QuestionForm'
import QuestionList from '../exercises/components/QuestionList'
import ExerciseTitleForm from '../exercises/components/ExerciseTitleForm'
import ManagementState from './ManagementState'
import useInstructorResource from './useInstructorResource'

function Preview({questions}) {
  const {t}=useTranslation('instructorManagement')
  const [answers,setAnswers]=useState({})
  const [finished,setFinished]=useState(false)
  const score=questions.filter(q=>answers[q.id]===q.correct_answer?.value).length
  return <div className="space-y-4">
    {questions.map(q=><fieldset key={q.id} className="space-y-2 rounded-md border border-border p-3">
      <legend dir="auto">{q.question_text}</legend>
      {(q.question_type==='true_false'?['true','false']:q.options).map(option=><label key={option} className="flex gap-2 items-center"><input type="radio" name={'q'+q.id} value={option} disabled={finished} checked={answers[q.id]===option} onChange={()=>setAnswers({...answers,[q.id]:option})}/>{q.question_type==='true_false'?t('exercises:'+option):option}</label>)}
      {finished&&<p>{t('exercises:correctAnswer')}: {q.correct_answer?.value}</p>}
    </fieldset>)}
    {finished?<p role="status">{t('score')}: {Math.round(score/questions.length*100)}%</p>:<Button disabled={Object.keys(answers).length!==questions.length} onClick={()=>setFinished(true)}>{t('submit')}</Button>}
  </div>
}

export default function QuizDetailsPage() {
  const {courseId,quizId}=useParams()
  const navigate=useNavigate()
  const {t}=useTranslation('instructorManagement')
  const path='/api/instructor/courses/'+courseId+'/quizzes/'+quizId
  const resource=useInstructorResource('quizDetail',path)
  const [page,setPage]=useState(1)
  const [params]=useSearchParams()
  const attempts=useInstructorResource('quizAttempts',path+'/attempts',{page,student_id:params.get('student_id')??''})
  const [editor,setEditor]=useState(null)
  const [title,setTitle]=useState(false)
  const [preview,setPreview]=useState(false)
  const [confirmation,setConfirmation]=useState(null)
  const [grade,setGrade]=useState(null)
  const quiz=resource.data
  const questions=[...(quiz?.questions??[])].sort((a,b)=>a.sort_order-b.sort_order)
  const draft=quiz?.status==='draft'
  const required=quiz?.type==='lesson'?5:10
  const previewReady = questions.length > 0 && questions.every(question => {
    const answer = question.correct_answer?.value
    return question.question_type === 'true_false' ? ['true', 'false'].includes(answer) :
      question.question_type === 'mcq' && Array.isArray(question.options) && question.options.length >= 2 && question.options.includes(answer)
  })
  const valid = questions.length === required && previewReady && questions.every(q => Number(q.points) === 1)
  const busy=resource.busy
  async function confirm(){
    try { await resource.mutate(confirmation.method,confirmation.url,confirmation.data); setConfirmation(null); if(confirmation.url===path&&confirmation.method==='delete')navigate('/instructor/quizzes') }
    catch { /* The server's error is displayed. */ }
  }
  async function move(index,direction){
    const ids=questions.map(q=>q.id)
    const target=index+direction
    const moved = ids[index]
    ids[index] = ids[target]
    ids[target] = moved
    try {await resource.mutate('patch',path+'/questions/reorder',{ids})}catch{ /* The server's error is displayed. */ }
  }
  async function saveQuestion(data){
    await resource.mutate(editor.id?'patch':'post',path+'/questions'+(editor.id?'/'+editor.id:''),{...data,points:1})
  }
  async function saveGrade(event){
    event.preventDefault()
    try{await attempts.mutate('patch',path+'/attempts/'+grade.id+'/grade',{score:Number(grade.score),reason:grade.reason.trim()});setGrade(null)}catch{ /* Keep the reason and score on failure. */ }
  }
  return <div className="space-y-5">
    <PageHeader title={quiz?.title??t('quizzes')} actions={<Button variant="outline" onClick={()=>navigate('/instructor/quizzes')}>{t('back')}</Button>}/>
    <ManagementState resource={resource}>
      {quiz&&['lesson','course'].includes(quiz.type)?<>
        <Card className="space-y-3">
          <Badge>{t('common:'+quiz.status)}</Badge><p>{t('quizRules',{count:required})}</p><p>{questions.length}/{required}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={busy||!draft} onClick={()=>setTitle(true)}>{t('common:edit')}</Button>
            <Button variant="secondary" disabled={!previewReady} onClick={()=>setPreview(true)}>{t('previewQuiz')}</Button>
            <Button disabled={busy||(draft&&!valid)} onClick={()=>setConfirmation({method:'patch',url:path,data:{status:draft?'published':'draft'}})}>{t(draft?'exercises:publish':'exercises:draft')}</Button>
            <Button variant="danger" disabled={busy} onClick={()=>setConfirmation({method:'delete',url:path})}>{t('common:remove')}</Button>
          </div>
        </Card>
        <div className="flex justify-between items-center"><h2>{t('exercises:questions')}</h2>{draft&&<Button disabled={busy||questions.length>=required} onClick={()=>setEditor({})}>{t('exercises:addQuestion')}</Button>}</div>
        <QuestionList questions={questions} draft={draft} busy={busy} onMove={move} onEdit={setEditor} onDelete={q=>setConfirmation({method:'delete',url:path+'/questions/'+q.id, name:q.question_text, id:q.id})}/>
        <Card title={t('attempts')}>
          <ManagementState resource={attempts}>
            <DataTable label={t('attempts')} rows={attempts.data?.data??[]} columns={[
              {key:'user',label:t('student'),render:v=>v?.name},{key:'attempt_number',label:t('attempt')},{key:'score',label:t('score'),render:v=>v==null?'—':v+'%'},
              {key:'is_passed',label:t('result'),render:v=>v==null?'—':t(v?'passed':'failed')},
              {key:'id',label:t('common:actions'),render:(_,a)=><Button variant="outline" disabled={!a.submitted_at} onClick={()=>setGrade({id:a.id,score:a.score??'',reason:''})}>{t('adjustGrade')}</Button>},
            ]}/>
            {attempts.data?.last_page>1&&<Pagination meta={attempts.data} onPageChange={setPage}/>}
          </ManagementState>
        </Card>
      </>:<Card>{t('unavailable')}</Card>}
    </ManagementState>
    <Modal title={t('common:edit')} open={title} onClose={()=>!busy&&setTitle(false)}>{title&&<ExerciseTitleForm group={quiz} busy={busy} onCancel={()=>setTitle(false)} onSave={async value=>{await resource.mutate('patch',path,{title:value});setTitle(false)}}/>}</Modal>
    <Modal title={t('exercises:questions')} size="lg" open={!!editor} onClose={()=>!busy&&setEditor(null)}>{editor&&<QuestionForm draftScope={path + ':' + (editor.id ?? 'new')} question={editor.id?editor:null} busy={busy} onSave={saveQuestion} onSaved={()=>setEditor(null)} onCancel={()=>setEditor(null)}/>}</Modal>
    <Modal title={t('previewQuiz')} size="lg" open={preview} onClose={()=>setPreview(false)}>{preview&&<Preview questions={questions}/>}</Modal>
    <ConfirmDialog open={!!confirmation} title={t('management:confirmAction')} busy={busy} onClose={()=>!busy&&setConfirmation(null)} onConfirm={confirm}
      confirmLabel={confirmation?.method === 'delete' ? t('common:remove') :
        t(confirmation?.data?.status === 'published' ? 'exercises:publish' : 'exercises:draft')}
      verifyText={confirmation?.method === 'delete' ? confirmation.id ?? quiz?.id : undefined}>
      {confirmation?.method === 'delete' ? t('common:ux.deleteRecord', { name: confirmation.name ?? quiz?.title }) :
        t('common:ux.changeQuiz', { name: quiz?.title })}
    </ConfirmDialog>
    <Modal title={t('adjustGrade')} open={!!grade} onClose={()=>!attempts.busy&&setGrade(null)}>{grade&&<form className="space-y-4" onSubmit={saveGrade}>
      <Input label={t('score')} type="number" min={0} max={100} step=".01" required value={grade.score} onChange={e=>setGrade({...grade,score:e.target.value})}/>
      <Textarea label={t('reason')} required maxLength={1000} value={grade.reason} onChange={e=>setGrade({...grade,reason:e.target.value})}/>
      <Button loading={attempts.busy} disabled={!grade.reason.trim()||grade.score===''} type="submit">{t('common:save')}</Button>
    </form>}</Modal>
  </div>
}
