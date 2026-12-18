import { useState } from 'react'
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

export default function LessonForm({ lesson, onSave, onCancel, busy }) {
  const { t, i18n } = useTranslation('lessons')
  const [failure, setFailure] = useState(null)
  const [detected, setDetected] = useState(null)
  const { register, handleSubmit, control, setValue, setError, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { title: lesson?.title ?? '', description: lesson?.description ?? '', video_url: lesson?.video_url ?? '', duration_seconds: lesson?.duration_seconds ?? '' },
  })
  const url = useWatch({ control, name: 'video_url' })
  const duration = useWatch({ control, name: 'duration_seconds' })
  const videoId = lessonVideoId(url)
  const disabled = busy || isSubmitting

  async function submit(values) {
    setFailure(null)
    try {
      await onSave({ title: values.title.trim(), description: values.description.trim() || null, video_url: values.video_url.trim(), duration_seconds: Number(values.duration_seconds) })
    } catch (error) {
      if (error.cancelled || error.name === 'ConditionError') return
      applyFieldErrors(error, setError, t, ['title', 'description', 'video_url', 'duration_seconds'])
      setFailure(error)
    }
  }

  return <form noValidate onSubmit={handleSubmit(submit)} className="space-y-6">
    {failure && <ErrorMessage>{errorText(t, failure)}</ErrorMessage>}
    <div className="grid gap-6 xl:grid-cols-2">
      <Card className="space-y-4" title={t('information')}>
        <Input label={t('lessonTitle')} required maxLength={255} dir="auto" disabled={disabled} error={errors.title}
          {...register('title', { validate: value => (!!value.trim() && value.trim().length <= 255) || t('invalid_title') })} />
        <Textarea label={t('description')} rows={5} dir="auto" disabled={disabled} error={errors.description} {...register('description')} />
        <Input label={t('videoUrl')} required maxLength={500} dir="ltr" type="url" hint={t('videoHint')} disabled={disabled} error={errors.video_url}
          {...register('video_url', { validate: value => (value.length <= 500 && !!lessonVideoId(value.trim())) || t('invalid_video_url') })} />
        <Input label={t('seconds')} required type="number" min={0} max={4294967295} step={1} disabled={disabled} error={errors.duration_seconds}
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
    <div className="flex flex-wrap justify-end gap-3">
      <Button variant="outline" disabled={disabled} onClick={onCancel}>{t('common:cancel')}</Button>
      <Button type="submit" loading={disabled}>{t('common:save')}</Button>
    </div>
  </form>
}
