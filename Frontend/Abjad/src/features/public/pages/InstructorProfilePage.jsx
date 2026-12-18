import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Breadcrumb from '../../../components/common/Breadcrumb'
import Button from '../../../components/common/Button'
import Card from '../../../components/common/Card'
import EmptyState from '../../../components/feedback/EmptyState'
import Loader from '../../../components/feedback/Loader'
import Pagination from '../../../components/tables/Pagination'
import CourseCard from '../components/CourseCard'
import GeneralError from '../components/GeneralError'
import InstructorAvatar from '../components/InstructorAvatar'
import { getPublicInstructor } from '../publicApi'

function Profile({ id }) {
  const { t } = useTranslation('public')
  const [query, setQuery] = useSearchParams()
  const [profile, setProfile] = useState(null)
  const [status, setStatus] = useState('loading')
  const [retry, setRetry] = useState(0)
  const number = Number(query.get('page'))
  const page = Number.isSafeInteger(number) && number > 0 ? number : 1

  useEffect(() => {
    window.scrollTo(0, 0)
    const controller = new AbortController()
    getPublicInstructor(id, page, controller.signal).then(data => {
      if (controller.signal.aborted) return
      setProfile(data)
      setStatus('success')
    }).catch(error => {
      if (!controller.signal.aborted) setStatus(error.response?.status === 404 ? 'missing' : 'error')
    })
    return () => controller.abort()
  }, [id, page, retry])

  const instructor = profile?.instructor
  const courses = profile?.courses
  const changePage = next => {
    setStatus('loading')
    setQuery(next === 1 ? {} : { page: next })
  }

  return (
    <div className="grid gap-6 pb-8">
      <Breadcrumb items={[
        { label: t('navigation:home'), to: '/' },
        { label: t('instructors.directory'), to: '/instructors' },
        { label: instructor?.name || t('instructors.profile') },
      ]} />
      {status === 'loading' && <Loader />}
      {status === 'missing' && (
        <Card><EmptyState title={t('instructors.missing')} action={(
          <Link className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline" to="/instructors">
            {t('instructors.all')}
          </Link>
        )} /></Card>
      )}
      {status === 'error' && <GeneralError message={t('instructors.profileError')} onRetry={() => {
        setStatus('loading')
        setRetry(count => count + 1)
      }} />}
      {status === 'success' && (
        <>
          <header className="flex flex-wrap items-start gap-4 rounded-lg border border-border bg-surface p-6 sm:p-8">
            <InstructorAvatar image={instructor.image} size={72} />
            <div className="min-w-0">
              <h1 className="text-3xl sm:text-4xl" dir="auto">{instructor.name}</h1>
              {instructor.bio && <p className="mt-3 max-w-prose whitespace-pre-line text-muted" dir="auto">{instructor.bio}</p>}
            </div>
          </header>
          <section className="grid gap-4" aria-labelledby="instructor-courses">
            <h2 className="text-xl" id="instructor-courses">{t('instructors.courses')}</h2>
            {courses.data.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {courses.data.map(course => <CourseCard course={course} key={course.id} />)}
              </div>
            ) : <Card><EmptyState title={t('instructors.noCourses')} action={page > 1 && (
              <Button variant="outline" onClick={() => changePage(1)}>{t('catalog.firstPage')}</Button>
            )} /></Card>}
            <Pagination meta={courses} onPageChange={changePage} />
          </section>
        </>
      )}
    </div>
  )
}

export default function InstructorProfilePage() {
  const { instructorId } = useParams()
  return <Profile key={instructorId} id={instructorId} />
}
