import { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import api from '../../../api/axios'
import PageHeader from '../../../components/common/PageHeader'
import Card from '../../../components/common/Card'
import Button from '../../../components/common/Button'
import Skeleton from '../../../components/feedback/Skeleton'
import { signedIn } from '../../auth/authSlice'

export default function LevelExamPage() {
  const {t}=useTranslation('instructorManagement')
  const dispatch=useDispatch()
  const [version,setVersion]=useState(0)
  const [data,setData]=useState(null)
  const [error,setError]=useState(false)
  const [answers,setAnswers]=useState({})
  const [result,setResult]=useState(null)
  const [busy,setBusy]=useState(false)
  useEffect(()=>{
    const controller=new AbortController()
    api.get('/api/student/level-exam',{signal:controller.signal}).then(response=>setData(response.data.data)).catch(()=>{if(!controller.signal.aborted)setError(true)})
    return ()=>controller.abort()
  },[version])
  function retry(){setError(false);setData(null);setAnswers({});setResult(null);setVersion(v=>v+1)}
  async function submit(event){
    event.preventDefault()
    if(busy)return
    setBusy(true);setError(false)
    try{
      await api.get('/sanctum/csrf-cookie')
      const response=await api.post('/api/student/level-exam/submit',{quiz_id:data.exam.id,answers:data.exam.questions.map(q=>({question_id:q.id,value:answers[q.id]}))})
      setResult(response.data.data)
      try{const account=await api.get('/api/student/me');dispatch(signedIn({role:'student',account:account.data.data??account.data.user}))}catch{/* Result was already saved. */}
    }catch{setError(true)}finally{setBusy(false)}
  }
  return <div className="space-y-5">
    <PageHeader title={t('levelExam')}/>
    {error&&<Card><p role="alert" className="text-error">{t('examError')}</p><Button variant="outline" onClick={retry}>{t('common:retry')}</Button></Card>}
    {!data&&!error&&<Card><Skeleton lines={4}/></Card>}
    {data&&!result&&<Card className="space-y-3"><h2>{data.level?.name&&t('common:levelNames.'+data.level.name,data.level.name)}</h2><p>{t('requiredCourses')}: {data.completed_courses}/{data.required_courses}</p>{!data.eligible&&!result&&<p>{t('exam_'+data.reason)}</p>}</Card>}
    {result?<Card className="space-y-3"><h2>{t(result.is_passed?'passed':'failed')}</h2><p>{t('score')}: {result.score}%</p><p>{t('level')}: {result.level?.name&&t('common:levelNames.'+result.level.name,result.level.name)}</p><Button onClick={retry}>{t('back')}</Button></Card>:
    data?.eligible&&<Card title={data.exam.title}><form className="space-y-5" onSubmit={submit}>
      <p>{t('passingScore')}: {data.exam.passing_score}%</p>
      {data.exam.questions.map(q=><fieldset key={q.id} className="border border-border rounded-md p-3 space-y-2"><legend dir="auto">{q.question_text}</legend>
        {q.options.map(option=><label className="flex gap-2 items-center" key={option}><input type="radio" required name={'q'+q.id} value={option} checked={answers[q.id]===option} disabled={busy} onChange={()=>setAnswers({...answers,[q.id]:option})}/>{q.question_type==='true_false'?t('exercises:'+option):option}</label>)}
      </fieldset>)}
      <Button type="submit" loading={busy} disabled={Object.keys(answers).length!==data.exam.questions.length}>{t('submit')}</Button>
    </form></Card>}
  </div>
}
