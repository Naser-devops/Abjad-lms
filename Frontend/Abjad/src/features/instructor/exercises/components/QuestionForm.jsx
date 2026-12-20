import { useSelector } from 'react-redux'
import AuthoringDraft from '../../../../components/forms/AuthoringDraft'
import FormErrorSummary from '../../../../components/forms/FormErrorSummary'
import { useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Plus, Trash2 } from 'lucide-react'
import Input from '../../../../components/forms/Input'
import Select from '../../../../components/forms/Select'
import Textarea from '../../../../components/forms/Textarea'
import Button from '../../../../components/common/Button'
import ErrorMessage from '../../../../components/feedback/ErrorMessage'
import { errorText } from '../../contentApi'

const draftFields = ['question_text', 'question_type', 'correct', 'explanation', 'options']

export default function QuestionForm({ question, onSave, onSaved, onCancel, busy, draftScope }) {
  const { t } = useTranslation('exercises')
  const owner = useSelector(state => state.instructorAuth?.instructor?.id)
  const draftKey = owner && draftScope && 'abjad:author:' + owner + ':question:' + draftScope
  const saved = useRef(false)
  const [failure, setFailure] = useState(null)
  const form = useForm({
    mode: 'onBlur', shouldFocusError: false,
    defaultValues: {
      question_text: question?.question_text ?? '', question_type: question?.question_type ?? 'mcq',
      options: question?.question_type === 'mcq' ? question.options ?? ['', ''] : ['', ''],
      correct: question?.correct_answer?.value ?? '', explanation: question?.explanation ?? '',
    },
  })
  const { register, control, setValue, setError, clearErrors, handleSubmit,
    formState: { errors, isSubmitting, isDirty, submitCount } } = form
  const options = useWatch({ control, name: 'options' })
  const setOptions = update => setValue('options', update(options), { shouldDirty: true })
  const type = useWatch({ control, name: 'question_type' })
  const correct = useWatch({ control, name: 'correct' })
  const choices = type === 'true_false' ? ['true', 'false'] : options.map(value => value.trim())
  const unique = [...new Set(choices.filter(Boolean))]
  const disabled = busy || isSubmitting

  async function submit(values) {
    setFailure(null)
    clearErrors(['options', 'correct'])
    if (choices.length < 2 || unique.length !== choices.length || choices.some(value => value.length > 500)) {
      setError('options', { message: t('invalidOptions') })
      return
    }
    if (!unique.includes(values.correct)) {
      setError('correct', { message: t('invalidAnswer') })
      return
    }
    try {
      const data = {
        question_text: values.question_text.trim(), question_type: type, options: choices,
        correct_answer: { value: values.correct }, explanation: values.explanation.trim() || null,
      }
      // Let the server keep the existing weight when editing a question.
      if (!question?.id) data.points = 1
      await onSave(data)
      saved.current = true
      onSaved?.()
    } catch (error) {
      if (error.cancelled || error.name === 'ConditionError') return
      for (const field of Object.keys(error.fields ?? {})) {
        if (field.startsWith('options')) setError('options', { message: t('invalidOptions') })
        else if (field.startsWith('correct_answer')) setError('correct', { message: t('invalidAnswer') })
        else if (['question_text', 'question_type', 'explanation'].includes(field)) setError(field, { message: t('management:validation') })
      }
      setFailure(error)
    }
  }

  return <form noValidate onSubmit={event => handleSubmit(submit)(event)} className="space-y-4">
    <AuthoringDraft form={form} draftKey={draftKey} fields={draftFields} dirty={isDirty} saved={saved} />
    <FormErrorSummary errors={errors} attempts={submitCount} fields={{ question_type: t('type'), question_text: t('question'),
      options: t('options'), correct: t('correctAnswer'), explanation: t('explanation') }} />
    {failure && <ErrorMessage>{failure.status === 409 ? t('protected') : errorText(t, failure)}</ErrorMessage>}
    <Select id="author-question_type" label={t('type')} disabled={disabled} error={errors.question_type}
      options={['mcq', 'true_false'].map(value => ({ value, label: t(value) }))}
      {...register('question_type', { onChange: () => setValue('correct', '') })} />
    <Textarea id="author-question_text" required label={t('question')} dir="auto" maxLength={5000} disabled={disabled} error={errors.question_text}
      {...register('question_text', { validate: value => (!!value.trim() && value.trim().length <= 5000) || t('invalidQuestion') })} />
    {type === 'mcq' && <fieldset id="author-options" tabIndex={-1} className="space-y-3">
      <legend className="font-semibold">{t('options')}</legend>
      {options.map((value, index) => <div className="flex items-end gap-2" key={index}>
        <div className="min-w-0 flex-1"><Input label={t('option', { number: index + 1 })} dir="auto" value={value} maxLength={500}
          disabled={disabled} onChange={event => {
            const newValue = event.target.value
            setOptions(previous => previous.map((item, i) => i === index ? newValue : item))
            if (correct === value.trim()) setValue('correct', '')
          }} /></div>
        <Button variant="outline" size="icon" aria-label={t('removeOption', { number: index + 1 })} disabled={disabled || options.length <= 2}
          onClick={() => { setOptions(previous => previous.filter((_, i) => i !== index)); if (correct === value.trim()) setValue('correct', '') }} startIcon={<Trash2 size={18} />} />
      </div>)}
      <Button variant="outline" disabled={disabled || options.length >= 50} startIcon={<Plus size={18} />} onClick={() => setOptions(previous => [...previous, ''])}>{t('addOption')}</Button>
      {errors.options && <ErrorMessage>{errors.options.message}</ErrorMessage>}
    </fieldset>}
    <Select id="author-correct" label={t('correctAnswer')} required disabled={disabled} error={errors.correct}
      options={[{ value: '', label: t('chooseAnswer') }, ...unique.map(value => ({ value, label: type === 'true_false' ? t(value) : value }))]}
      {...register('correct', { required: t('invalidAnswer') })} />
    <Textarea id="author-explanation" label={t('explanation')} dir="auto" maxLength={5000} disabled={disabled} error={errors.explanation} {...register('explanation')} />
    <div className="flex flex-wrap justify-end gap-2">
      <Button variant="outline" disabled={disabled} onClick={() => { if (!isDirty || window.confirm(t('common:ux.unsavedTitle'))) onCancel() }}>{t('common:cancel')}</Button>
      <Button type="submit" loading={disabled}>{t('common:save')}</Button>
    </div>
  </form>
}
