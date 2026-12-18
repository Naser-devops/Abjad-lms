import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Card from '../../../components/common/Card'
import InstructorAvatar from './InstructorAvatar'

export default function InstructorCard({ instructor }) {
  const { t } = useTranslation('public')

  return (
    <Card className="flex h-full flex-col gap-3">
      <div className="flex items-center gap-3">
        <InstructorAvatar image={instructor.image} />
        <div className="min-w-0">
          <h3 className="text-lg" dir="auto">{instructor.name}</h3>
          <p className="text-sm text-muted">
            {t('instructors.courseCount', { count: instructor.published_courses_count })}
          </p>
        </div>
      </div>
      {instructor.bio && <p className="line-clamp-3 text-sm text-muted" dir="auto">{instructor.bio}</p>}
      <Link to={'/instructors/' + instructor.id}
        aria-label={t('instructors.viewNamed', { name: instructor.name })}
        className="mt-auto inline-flex min-h-11 w-fit items-center gap-2 font-semibold text-primary hover:underline">
        {t('instructors.view')} <ArrowRight size={16} className="rtl:rotate-180" aria-hidden="true" />
      </Link>
    </Card>
  )
}
