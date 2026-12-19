import { useState, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import PageHeader from '../../../components/common/PageHeader'
import Card from '../../../components/common/Card'
import Input from '../../../components/forms/Input'
import Textarea from '../../../components/forms/Textarea'
import FileUpload from '../../../components/forms/FileUpload'
import Button from '../../../components/common/Button'
import ContentImage from '../ContentImage'
import getImageUrl from '../../../utils/getImageUrl'
import { setInstructor } from '../../auth/instructor/instructorAuthSlice'
import useInstructorResource from './useInstructorResource'
import ManagementState from './ManagementState'

function ProfileForm({ account, resource }) {
  const { t } = useTranslation('instructorManagement')
  const dispatch = useDispatch()
  const [preview, setPreview] = useState(null)
  const { register, handleSubmit, setError, formState: { errors } } = useForm({
    defaultValues: { name: account.name, phone: account.phone ?? '', nationality: account.nationality ?? '', bio: account.bio ?? '' },
  })
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])
  function validImage(file) { return /\.(jpg|jpeg|png|webp)$/i.test(file.name) && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type) && file.size <= 3 * 1024 * 1024 }
  async function submit(values) {
    const form = new FormData()
    form.append('_method', 'PATCH')
    for (const field of ['name','phone','nationality','bio']) form.append(field, values[field].trim())
    if (values.image?.[0]) form.append('image', values.image[0])
    try {
      const updated = await resource.mutate('post', '/api/instructor/me', form, false)
      dispatch(setInstructor(updated))
      resource.reload()
    } catch (error) { for (const field of Object.keys(error.fields ?? {})) setError(field, { message: t('management:validation') }) }
  }
  return <Card>
    <form noValidate onSubmit={handleSubmit(submit)} className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        <Input label={t('common:name')} required error={errors.name} {...register('name', { validate: v => (!!v.trim() && v.length <= 100) || t('management:validation') })} />
        <Input label={t('email')} value={account.email ?? ''} readOnly />
        <Input label={t('phone')} error={errors.phone} maxLength={30} {...register('phone', { maxLength: 30 })} />
        <Input label={t('nationality')} error={errors.nationality} maxLength={100} {...register('nationality', { maxLength: 100 })} />
        <Textarea label={t('bio')} error={errors.bio} maxLength={5000} {...register('bio', { maxLength: 5000 })} />
        <Button type="submit" loading={resource.busy}>{t('common:save')}</Button>
      </div>
      <div className="space-y-3">
        <ContentImage src={preview || getImageUrl(account.image)} className="w-40 aspect-square rounded-full" />
        <FileUpload label={t('profileImage')} accept=".jpg,.jpeg,.png,.webp" hint={t('profileImageHint')} error={errors.image}
          {...register('image', { validate: files => !files?.[0] || validImage(files[0]) || t('profileImageHint'), onChange: e => {
            const file = e.target.files?.[0]; setPreview(file && validImage(file) ? URL.createObjectURL(file) : null)
          } })} />
      </div>
    </form>
  </Card>
}

export default function ProfilePage() {
  const { t } = useTranslation('instructorManagement')
  const resource = useInstructorResource('profile', '/api/instructor/me')
  return <div className="space-y-6"><PageHeader title={t('profile')} />
    <ManagementState resource={resource}>{resource.data && <ProfileForm key={resource.data.updated_at} account={resource.data} resource={resource} />}</ManagementState>
  </div>
}
