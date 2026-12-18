import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import InstructorCard from './InstructorCard'
import { getPublicInstructors } from '../publicApi'

export default function HomeInstructors() {
  const { t } = useTranslation('public')
  const [instructors, setInstructors] = useState([])

  useEffect(() => {
    const controller = new AbortController()
    getPublicInstructors(1, controller.signal, 3).then(result => {
      if (!controller.signal.aborted) setInstructors(result.data.filter(instructor => instructor.published_courses_count > 0))
    }).catch(() => {
      // The homepage remains usable if the optional instructor section is unavailable.
    })
    return () => controller.abort()
  }, [])

  if (instructors.length === 0) return null

  return (
    <section aria-labelledby="home-instructors">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-2xl sm:text-3xl" id="home-instructors">{t('instructors.title')}</h2>
        <Link to="/instructors" className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline">
          {t('instructors.all')}
        </Link>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {instructors.map(instructor => <li key={instructor.id}><InstructorCard instructor={instructor} /></li>)}
      </ul>
    </section>
  )
}
