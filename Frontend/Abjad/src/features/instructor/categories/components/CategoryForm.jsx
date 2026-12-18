import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import Button from '../../../../components/common/Button'
import Input from '../../../../components/forms/Input'
import Textarea from '../../../../components/forms/Textarea'
import ErrorMessage from '../../../../components/feedback/ErrorMessage'
import ContentImage from '../../ContentImage'
import getImageUrl from '../../../../utils/getImageUrl'
import { applyFieldErrors, errorText } from '../../contentApi'

export default function CategoryForm({ category, onSave, onCancel, busy }) {
  const { t } = useTranslation('categories')
  const [failure, setFailure] = useState(null)
  const { register, handleSubmit, control, setError, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { name: category?.name ?? '', description: category?.description ?? '', image: category?.image ?? '' },
  })
  const image = useWatch({ control, name: 'image' })
  async function submit(values) {
    setFailure(null)
    try {
      await onSave({ name: values.name.trim(), description: values.description.trim() || null, image: values.image.trim() })
    } catch (error) {
      if (error.cancelled) return
      applyFieldErrors(error, setError, t, ['name', 'description', 'image'])
      setFailure(error)
    }
  }
  const disabled = busy || isSubmitting
  return <form noValidate onSubmit={handleSubmit(submit)} className="space-y-4">
    {failure && <ErrorMessage>{errorText(t, failure)}</ErrorMessage>}
    <Input label={t('name')} required maxLength={100} error={errors.name} disabled={disabled}
      {...register('name', { validate: v => (!!v.trim() && v.trim().length <= 100) || t('invalid_name') })} />
    <Textarea label={t('description')} error={errors.description} disabled={disabled} dir="auto"
      {...register('description')} />
    <Input label={t('image')} hint={t('imageHint')} required maxLength={255} error={errors.image}
      disabled={disabled} dir="ltr" {...register('image', { validate: v => (!!v.trim() && v.trim().length <= 255) || t('invalid_image') })} />
    <ContentImage src={getImageUrl(image)} className="h-32 w-full" />
    <div className="flex flex-wrap justify-end gap-3">
      <Button variant="outline" disabled={disabled} onClick={onCancel}>{t('common:cancel')}</Button>
      <Button type="submit" loading={disabled}>{t('common:save')}</Button>
    </div>
  </form>
}
