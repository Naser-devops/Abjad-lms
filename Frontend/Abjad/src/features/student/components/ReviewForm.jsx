import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Button from '../../../components/common/Button'
import Textarea from '../../../components/forms/Textarea'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import StarRating from './StarRating'

export default function ReviewForm({ review, onSave, onCancel, saving, serverError }) {
  const { t } = useTranslation()
  const [courseRating, setCourseRating] = useState(review?.course_rating || 0)
  const [instructorRating, setInstructorRating] = useState(review?.instructor_rating || 0)
  const [comment, setComment] = useState(review?.comment || '')
  const [invalid, setInvalid] = useState(false)

  function submit(event) {
    event.preventDefault()
    if (saving) return
    if (courseRating < 1 || courseRating > 5 || instructorRating < 1 || instructorRating > 5 || comment.length > 5000) {
      setInvalid(true)
      return
    }
    setInvalid(false)
    onSave({ course_rating: Number(courseRating), instructor_rating: Number(instructorRating), comment: comment.trim() || null })
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <StarRating label={t('reviewCourseRating')} value={courseRating} onChange={setCourseRating} />
      <StarRating label={t('reviewInstructorRating')} value={instructorRating} onChange={setInstructorRating} />
      <Textarea label={t('reviewComment')} value={comment} onChange={event => setComment(event.target.value)} maxLength={5000} disabled={saving} />
      {invalid && <ErrorMessage>{t('validation:reviewRatings')}</ErrorMessage>}
      {serverError && <ErrorMessage>{t(serverError)}</ErrorMessage>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" loading={saving}>{review ? t('save') : t('reviewSubmit')}</Button>
        {onCancel && <Button variant="outline" disabled={saving} onClick={onCancel}>{t('cancel')}</Button>}
      </div>
    </form>
  )
}
