import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useDispatch, useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import api from '../../../api/axios'
import PageHeader from '../../../components/common/PageHeader'
import Card from '../../../components/common/Card'
import Input from '../../../components/forms/Input'
import FileUpload from '../../../components/forms/FileUpload'
import Badge from '../../../components/common/Badge'
import Button from '../../../components/common/Button'
import { setInstructor } from '../../auth/instructor/instructorAuthSlice'
import { apiError, errorText } from '../contentApi'
import useInstructorResource from './useInstructorResource'
import ManagementState from './ManagementState'
import formatDate from '../../../utils/formatDate'

const url = '/api/instructor/application'

function ApplicationForm({ application, resource, onSaved }) {
  const { t } = useTranslation('instructorManagement')
  const creating = application.approval_status === 'incomplete'
  const { register, handleSubmit, setError, formState: { errors } } = useForm({
    defaultValues: { specialization: application.specialization ?? '', qualification: application.qualification ?? '', experience_years: application.experience_years ?? '' },
  })
  const cvValid = file => /\.pdf$/i.test(file.name) && file.size <= 5 * 1024 * 1024
  const certificateValid = file => /\.(pdf|jpg|jpeg|png)$/i.test(file.name) && file.size <= 5 * 1024 * 1024
  async function submit(values) {
    const form = new FormData()
    if (!creating) form.append('_method', 'PATCH')
    for (const field of ['specialization','qualification','experience_years']) form.append(field, values[field])
    if (values.cv?.[0]) form.append('cv', values.cv[0])
    for (const file of Array.from(values.certificates ?? [])) form.append('certificates[]', file)
    try {
      await resource.mutate('post', url, form, false)
      await onSaved()
    } catch (error) {
      for (const field of Object.keys(error.fields ?? {})) setError(field.startsWith('certificates') ? 'certificates' : field, { message: t('management:validation') })
    }
  }
  return <Card title={t('applicationForm')}>
    <form className="space-y-4" noValidate onSubmit={handleSubmit(submit)}>
      <Input label={t('specialization')} required error={errors.specialization} maxLength={255} {...register('specialization', { validate: v => (!!v.trim() && v.length <= 255) || t('management:validation') })} />
      <Input label={t('qualification')} required error={errors.qualification} maxLength={255} {...register('qualification', { validate: v => (!!v.trim() && v.length <= 255) || t('management:validation') })} />
      <Input label={t('experience')} required type="number" min={0} max={100} error={errors.experience_years}
        {...register('experience_years', { validate: v => (v !== '' && Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 100) || t('management:validation') })} />
      <FileUpload label={t('cv')} required={creating} accept=".pdf" error={errors.cv} hint={t('cvHint')}
        {...register('cv', { validate: files => (files?.[0] ? cvValid(files[0]) : !creating) || t('cvHint') })} />
      <FileUpload label={t('certificates')} required={creating} accept=".pdf,.jpg,.jpeg,.png" multiple error={errors.certificates} hint={t('certHint')}
        {...register('certificates', { validate: files => (!files?.length ? !creating : files.length <= 8 && Array.from(files).every(certificateValid)) || t('certHint') })} />
      <Button type="submit" loading={resource.busy}>{t(creating ? 'submitApplication' : 'common:save')}</Button>
    </form>
  </Card>
}

export default function ApplicationPage({ onLogout }) {
  const { t } = useTranslation('instructorManagement')
  const dispatch = useDispatch()
  const instructor = useSelector(state => state.instructorAuth.instructor)
  const [editing, setEditing] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const resource = useInstructorResource('application', url)
  const application = resource.data
  const status = application?.approval_status
  async function refresh() {
    const response = await api.get('/api/instructor/me')
    dispatch(setInstructor(response.data.data))
    setEditing(false)
    resource.reload()
  }
  async function resubmit() {
    try { await resource.mutate('post', url + '/resubmit', {}, false); await refresh() }
    catch { /* The server provides validation and authorization feedback. */ }
  }
  async function download(path, name) {
    if (downloading) return
    setDownloading(true)
    try {
      const response = await api.get(url + '/documents/' + path, { responseType: 'blob' })
      const extension = response.data.type.includes('pdf') ? 'pdf' : response.data.type.includes('png') ? 'png' : 'jpg'
      const objectUrl = URL.createObjectURL(response.data)
      const link = document.createElement('a'); link.href = objectUrl; link.download = name + '.' + extension; link.click()
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    } catch (error) { toast.error(errorText(t, apiError(error))) }
    finally { setDownloading(false) }
  }
  return <div className="space-y-5">
    <PageHeader title={t('application')} actions={onLogout && !instructor?.can_access_dashboard ? <Button variant="outline" onClick={onLogout}>{t('navigation:logout')}</Button> : null} />
    <ManagementState resource={resource}>
      {application && <>
        <Card className="space-y-3">
          <Badge tone={status === 'approved' ? 'success' : status === 'rejected' ? 'error' : 'warning'}>{t('common:' + status)}</Badge>
          <p>{t('application_' + status)}</p>
          {application.submitted_at && <p>{t('submitted')}: {formatDate(application.submitted_at)}</p>}
          {application.rejection_reason && <p className="text-error whitespace-pre-wrap" dir="auto">{application.rejection_reason}</p>}
          {status !== 'incomplete' && <dl className="grid gap-3">
            {['specialization','qualification','experience_years'].map(field => <div key={field}><dt className="text-muted">{t(field === 'experience_years' ? 'experience' : field)}</dt><dd dir="auto">{application[field] ?? '—'}</dd></div>)}
          </dl>}
          {application.has_cv && <Button variant="outline" disabled={downloading} onClick={() => download('cv','cv')}>{t('downloadCv')}</Button>}
          {Array.from({ length: application.certificate_count ?? 0 }, (_, index) =>
            <Button key={index} variant="outline" disabled={downloading} onClick={() => download('certificates/' + index, 'certificate-' + (index + 1))}>{t('certificate', { number: index + 1 })}</Button>)}
          {status === 'rejected' && <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={resource.busy} onClick={() => setEditing(v => !v)}>{t('editApplication')}</Button>
            <Button disabled={resource.busy || editing} onClick={resubmit}>{t('resubmit')}</Button></div>}
        </Card>
        {(status === 'incomplete' || (status === 'rejected' && editing)) && <ApplicationForm application={application} resource={resource} onSaved={refresh} />}
      </>}
    </ManagementState>
  </div>
}
