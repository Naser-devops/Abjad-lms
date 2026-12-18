import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import Button from '../../../../components/common/Button'
import Input from '../../../../components/forms/Input'
import ErrorMessage from '../../../../components/feedback/ErrorMessage'
import { useState } from 'react'
import { errorText } from '../../contentApi'

export default function ExerciseTitleForm({ group, busy, onSave, onCancel }) {
  const { t } = useTranslation('exercises')
  const [failure, setFailure] = useState(null)
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({ defaultValues: { title: group?.title ?? '' } })
  async function submit(values) {
    setFailure(null)
    try { await onSave(values.title.trim()) }
    catch (error) {
      if (error.cancelled || error.name === 'ConditionError') return
      if (error.fields?.title) setError('title', { message: t('invalidTitle') })
      setFailure(error)
    }
  }
  return <form noValidate onSubmit={handleSubmit(submit)} className="space-y-4">
    {failure && <ErrorMessage>{failure.status === 409 ? t('protected') : errorText(t, failure)}</ErrorMessage>}
    <Input label={t('groupTitle')} required maxLength={255} dir="auto" disabled={busy || isSubmitting} error={errors.title}
      {...register('title', { validate: value => (!!value.trim() && value.trim().length <= 255) || t('invalidTitle') })} />
    <div className="flex flex-wrap justify-end gap-2">
      <Button variant="outline" disabled={busy || isSubmitting} onClick={onCancel}>{t('common:cancel')}</Button>
      <Button type="submit" loading={busy || isSubmitting}>{t('common:save')}</Button>
    </div>
  </form>
}
