import { useSelector } from 'react-redux'
import AuthoringDraft from '../../../../components/forms/AuthoringDraft'
import FormErrorSummary from '../../../../components/forms/FormErrorSummary'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import Input from '../../../../components/forms/Input'
import Textarea from '../../../../components/forms/Textarea'
import Select from '../../../../components/forms/Select'
import FileUpload from '../../../../components/forms/FileUpload'
import Button from '../../../../components/common/Button'
import Card from '../../../../components/common/Card'
import ErrorMessage from '../../../../components/feedback/ErrorMessage'
import getImageUrl from '../../../../utils/getImageUrl'
import ContentImage from '../../ContentImage'
import { applyFieldErrors, errorText } from '../../contentApi'
import { youtubeEmbed } from '../youtube'

const draftFields = ["title","description","preview_video","category_id","level_id"]

export default function CourseForm({ course, options, onSave, onSaved, onCancel, busy, draftScope }) {
  const { t } = useTranslation('courses')
  const [preview, setPreview] = useState(null)
  const owner = useSelector(state => state.instructorAuth?.instructor?.id)
  const draftKey = owner && 'abjad:author:' + owner + ':course:' + draftScope
  const saved = useRef(false)
  const [failure, setFailure] = useState(null)
  const form = useForm({
    mode: 'onBlur', shouldFocusError: false,
    defaultValues: {
      title: course?.title ?? '', description: course?.description ?? '', preview_video: course?.preview_video ?? '',
      category_id: course?.category_id ? String(course.category_id) : '', level_id: course?.level_id ? String(course.level_id) : '',
    },
  })
  const { register, handleSubmit, setError, formState: { errors, isDirty, isSubmitting, submitCount } } = form
  const checkCourseList = !course && (failure?.invalidResponse || failure?.uncertainWrite)
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  function previewFile(event) {
    const file = event.target.files?.[0]
    setPreview(file && validFile(event.target.files) === true ? URL.createObjectURL(file) : null)
  }

  const categories = options.activeCategories.map(category => ({ value: String(category.id), label: category.name }))
  if (course?.category && !categories.some(category => category.value === String(course.category_id))) {
    categories.unshift({ value: String(course.category_id), label: course.category.name + ' (' + t('inactiveCategory') + ')' })
  }

  function validFile(value) {
    const chosen = value?.[0]
    if (!chosen) return course ? true : t('invalid_thumbnail')
    return (/\.(jpe?g|png|webp)$/i.test(chosen.name) &&
      ['image/jpeg', 'image/png', 'image/webp'].includes(chosen.type) && chosen.size <= 4 * 1024 * 1024) || t('invalid_thumbnail')
  }

  async function submit(values) {
    if (checkCourseList) return
    setFailure(null)
    // Only metadata fields accepted by CourseRequest are sent.
    const data = { title: values.title.trim(), description: values.description.trim(), level_id: values.level_id }
    if (!course || String(course.category_id) !== values.category_id) data.category_id = values.category_id
    if (values.thumbnail?.[0]) data.thumbnail = values.thumbnail[0]
    if (!course || (course.preview_video ?? '') !== values.preview_video.trim()) data.preview_video = values.preview_video.trim()
    try {
      const course = await onSave(data)
      saved.current = true
      onSaved?.(course)
    } catch (error) {
      if (error.cancelled || error.name === 'ConditionError') return
      applyFieldErrors(error, setError, t, ['title', 'description', 'thumbnail', 'preview_video', 'category_id', 'level_id'])
      setFailure(error)
    }
  }

  const disabled = busy || isSubmitting
  return <form className="space-y-6" onSubmit={event => handleSubmit(submit)(event)} noValidate>
    <AuthoringDraft form={form} draftKey={draftKey} fields={draftFields} dirty={isDirty} saved={saved} />
    <FormErrorSummary errors={errors} attempts={submitCount} fields={Object.fromEntries(Object.entries({"title":"courseTitle","description":"description","preview_video":"previewVideo","category_id":"category","level_id":"level","thumbnail":"thumbnail"}).map(([name, label]) => [name, t(label)]))} />
    {failure && <ErrorMessage>{checkCourseList ? t('checkCreatedCourse') : errorText(t, failure)}</ErrorMessage>}
    <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <Card className="space-y-4" title={t('information')}>
        <Input id="author-title" label={t('courseTitle')} required maxLength={255} error={errors.title} dir="auto" disabled={disabled}
          {...register('title', { validate: v => (!!v.trim() && v.trim().length <= 255) || t('invalid_title') })} />
        <Textarea id="author-description" label={t('description')} required rows={7} error={errors.description} dir="auto" disabled={disabled}
          {...register('description', { validate: v => !!v.trim() || t('invalid_description') })} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select id="author-category_id" label={t('category')} required error={errors.category_id} disabled={disabled}
            options={[{ value: '', label: t('chooseCategory') }, ...categories]}
            {...register('category_id', { required: t('invalid_category_id') })} />
          <Select id="author-level_id" label={t('level')} required error={errors.level_id} disabled={disabled}
            options={[{ value: '', label: t('chooseLevel') }, ...options.levels.map(level => ({ value: String(level.id), label: level.name }))]}
            {...register('level_id', { required: t('invalid_level_id') })} />
        </div>
        {!categories.length && <ErrorMessage>{t('noCategories')}</ErrorMessage>}
        {!options.levels.length && <ErrorMessage>{t('noLevels')}</ErrorMessage>}
        <Input id="author-preview_video" label={t('previewVideo')} hint={t('videoHint')} type="url" dir="ltr" maxLength={500}
          error={errors.preview_video} disabled={disabled} {...register('preview_video', {
            validate: value => !value.trim() || (course && value.trim() === course.preview_video) ||
              (value.trim().length <= 500 && !!youtubeEmbed(value.trim())) || t('invalid_preview_video'),
          })} />
      </Card>
      <Card title={t('thumbnail')} className="space-y-4 self-start">
        <ContentImage src={preview || getImageUrl(course?.thumbnail)}
          className="aspect-video w-full" />
        <FileUpload id="author-thumbnail" label={t(course ? 'replaceThumbnail' : 'uploadThumbnail')} required={!course}
          hint={t('thumbnailHint')} accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          disabled={disabled} error={errors.thumbnail} {...register('thumbnail', { validate: validFile, onChange: previewFile })} />
      </Card>
    </div>
    <div className="flex flex-wrap justify-end gap-3">
      <Button variant="outline" disabled={disabled} onClick={onCancel}>{t('common:cancel')}</Button>
      <Button type="submit" loading={disabled} disabled={checkCourseList || !categories.length || !options.levels.length}>
        {t(course ? 'common:save' : 'create')}
      </Button>
    </div>
  </form>
}
