import { useSelector } from 'react-redux'
import AuthoringDraft from '../../../../components/forms/AuthoringDraft'
import FormErrorSummary from '../../../../components/forms/FormErrorSummary'
import { useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import Card from '../../../../components/common/Card'
import Button from '../../../../components/common/Button'
import Input from '../../../../components/forms/Input'
import Textarea from '../../../../components/forms/Textarea'
import ErrorMessage from '../../../../components/feedback/ErrorMessage'
import { applyFieldErrors, errorText } from '../../contentApi'
import { lessonVideoId } from '../youtube'
import YouTubePlayer from './YouTubePlayer'
import formatDuration from '../../../../utils/formatDuration'

const draftFields = ["title","description","video_url","duration_seconds","transcript","captions_language","resource_url","resource_label"]

export default function LessonForm({ lesson, onSave, onSaved, onCancel, busy, draftScope }) {
  const { t, i18n } = useTranslation('lessons')
  const owner = useSelector(state => state.instructorAuth?.instructor?.id)
  const draftKey = owner && 'abjad:author:' + owner + ':lesson:' + draftScope
  const saved = useRef(false)
  const [failure, setFailure] = useState(null)
  const [detected, setDetected] = useState(null)
  const form = useForm({
    mode: 'onBlur', shouldFocusError: false,
    defaultValues: { title: lesson?.title ?? '', description: lesson?.description ?? '', video_url: lesson?.video_url ?? '', duration_seconds: lesson?.duration_seconds ?? '',
      transcript: lesson?.transcript ?? '', captions_language: lesson?.captions_language ?? '',
      resource_url: lesson?.resource_url ?? '', resource_label: lesson?.resource_label ?? '' },
  })
  const { register, handleSubmit, setError, control, setValue, formState: { errors, isDirty, isSubmitting, submitCount } } = form
  const url = useWatch({ control, name: 'video_url' })
  const duration = useWatch({ control, name: 'duration_seconds' })
  const videoId = lessonVideoId(url)
  const disabled = busy || isSubmitting

  async function submit(values) {
    setFailure(null)
    try {
      await onSave({ title: values.title.trim(), description: values.description.trim() || null, video_url: values.video_url.trim(), duration_seconds: Number(values.duration_seconds),
        transcript: values.transcript.trim() || null, captions_language: values.captions_language.trim() || null,
        resource_url: values.resource_url.trim() || null, resource_label: values.resource_label.trim() || null })
      saved.current = true
      onSaved?.()
    } catch (error) {
      if (error.cancelled || error.name === 'ConditionError') return
      applyFieldErrors(error, setError, t, ['title', 'description', 'video_url', 'duration_seconds']
        .concat(draftFields.slice(4)))
      setFailure(error)
    }
  }

  return <form noValidate onSubmit={event => handleSubmit(submit)(event)} className="space-y-6">
    <AuthoringDraft form={form} draftKey={draftKey} fields={draftFields} dirty={isDirty} saved={saved} />
    <FormErrorSummary errors={errors} attempts={submitCount} fields={Object.fromEntries(Object.entries({"title":"lessonTitle","description":"description","video_url":"videoUrl","duration_seconds":"seconds","transcript":"common:ux.transcript","captions_language":"common:ux.captions","resource_url":"common:ux.resourceUrl","resource_label":"common:ux.resourceLabel"}).map(([name, label]) => [name, t(label)]))} />
    {failure && <ErrorMessage>{errorText(t, failure)}</ErrorMessage>}
    <div className="grid gap-6 xl:grid-cols-2">
      <Card className="space-y-4" title={t('information')}>
        <Input id="author-title" label={t('lessonTitle')} required maxLength={255} dir="auto" disabled={disabled} error={errors.title}
          {...register('title', { validate: value => (!!value.trim() && value.trim().length <= 255) || t('invalid_title') })} />
        <Textarea id="author-description" label={t('description')} rows={5} dir="auto" disabled={disabled} error={errors.description} {...register('description')} />
        <Input id="author-video_url" label={t('videoUrl')} required maxLength={500} dir="ltr" type="url" hint={t('videoHint')} disabled={disabled} error={errors.video_url}
          {...register('video_url', { validate: value => (value.length <= 500 && !!lessonVideoId(value.trim())) || t('invalid_video_url') })} />
        <Input id="author-duration_seconds" label={t('seconds')} required type="number" min={0} max={4294967295} step={1} disabled={disabled} error={errors.duration_seconds}
          hint={duration !== '' && Number.isInteger(Number(duration)) && Number(duration) >= 0 ? formatDuration(Number(duration), i18n.language) : t('durationHint')}
          {...register('duration_seconds', { validate: value => (value !== '' && Number.isInteger(Number(value)) && Number(value) >= 0 && Number(value) <= 4294967295) || t('invalid_duration_seconds') })} />
        {detected?.videoId === videoId && <p className="text-sm text-success">{t('durationDetected')}</p>}
      </Card>
      <Card title={t('preview')}>
        {videoId ? <YouTubePlayer key={videoId} videoId={videoId} onDuration={seconds => {
          if (lesson && videoId === lessonVideoId(lesson.video_url) && lesson.duration_seconds > 0) return
          setDetected({ videoId, seconds })
          setValue('duration_seconds', seconds, { shouldValidate: true, shouldDirty: true })
        }} /> : <p className="text-muted">{t('previewHint')}</p>}
      </Card>
    </div>
    <Card className="space-y-4" title={t('common:ux.lessonMaterials')}>
      <p className="text-sm text-muted">{t('common:ux.lessonAccessHint')}</p>
      <Textarea id="author-transcript" label={t('common:ux.transcript')} dir="auto" rows={6} maxLength={20000}
        disabled={disabled} error={errors.transcript} {...register('transcript')} />
      <Input id="author-captions_language" label={t('common:ux.captions')} dir="ltr" placeholder="ar" maxLength={35}
        disabled={disabled} error={errors.captions_language} {...register('captions_language', {
          validate: value => !value.trim() || /^[a-z]{2,3}(-[a-zA-Z0-9]{2,8})*$/.test(value.trim()) || t('common:ux.invalidCaptionLanguage'),
        })} />
      <Input id="author-resource_url" label={t('common:ux.resourceUrl')} dir="ltr" type="url" maxLength={500}
        disabled={disabled} error={errors.resource_url} {...register('resource_url', {
          validate: (value, values) => (!value.trim() ? !values.resource_label.trim() : /^https:\/\//i.test(value.trim())) || t('common:ux.invalidResourceUrl'),
        })} />
      <Input id="author-resource_label" label={t('common:ux.resourceLabel')} dir="auto" maxLength={255}
        disabled={disabled} error={errors.resource_label} {...register('resource_label', {
          validate: (value, values) => !values.resource_url.trim() || !!value.trim() || t('common:ux.invalidResourceLabel'),
        })} />
    </Card>
    <div className="flex flex-wrap justify-end gap-3">
      <Button variant="outline" disabled={disabled} onClick={onCancel}>{t('common:cancel')}</Button>
      <Button type="submit" loading={disabled}>{t('common:save')}</Button>
    </div>
  </form>
}
