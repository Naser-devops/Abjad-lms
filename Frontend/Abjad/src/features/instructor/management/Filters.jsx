import { useTranslation } from 'react-i18next'
import Card from '../../../components/common/Card'
import Input from '../../../components/forms/Input'
import Select from '../../../components/forms/Select'
import Button from '../../../components/common/Button'
import { useState } from 'react'

export function CourseSelect({ courses = [], value, onChange, required = false }) {
  const { t } = useTranslation('instructorManagement')
  return <Select label={t('course')} required={required} value={value} onChange={event => onChange(event.target.value)}
    options={[{ value: '', label: t(required ? 'chooseCourse' : 'all') }, ...courses.map(course => ({ value: String(course.id), label: course.title }))]} />
}

export default function Filters({ courses, onApply, initialValues, search = true, dates = false, ratings = false }) {
  const { t } = useTranslation('instructorManagement')
  const [form, setForm] = useState({ search: '', course_id: '', date_from: '', date_to: '', course_rating: '', instructor_rating: '', ...initialValues })
  const change = (field, value) => setForm(previous => ({ ...previous, [field]: value }))
  return <Card>
    <form className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-4" onSubmit={event => {
      event.preventDefault()
      const data = { course_id: form.course_id }
      if (search) data.search = form.search.trim()
      if (dates) { data.date_from = form.date_from; data.date_to = form.date_to }
      if (ratings) { data.course_rating = form.course_rating; data.instructor_rating = form.instructor_rating }
      onApply(data)
    }}>
      {search && <Input label={t('common:search')} value={form.search} maxLength={100} onChange={e => change('search', e.target.value)} />}
      <CourseSelect courses={courses} value={form.course_id} onChange={value => change('course_id', value)} />
      {dates && <>
        <Input label={t('from')} type="date" value={form.date_from} onChange={e => change('date_from', e.target.value)} />
        <Input label={t('to')} type="date" min={form.date_from || undefined} value={form.date_to} onChange={e => change('date_to', e.target.value)} />
      </>}
      {ratings && ['course_rating', 'instructor_rating'].map(field => <Select key={field} label={t(field)}
        value={form[field]} onChange={e => change(field, e.target.value)} options={[{ value: '', label: t('all') }, ...[1,2,3,4,5].map(value => ({ value: String(value), label: String(value) }))]} />)}
      <Button type="submit">{t('apply')}</Button>
    </form>
  </Card>
}
