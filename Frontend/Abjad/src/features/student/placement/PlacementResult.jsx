import { Link, useLocation } from 'react-router-dom'
import { Award, ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Card from '../../../components/common/Card'
import CourseCard from '../../public/components/CourseCard'
import { courseReturnPath } from '../../auth/courseReturnPath'

export default function PlacementResult({ result }) {
  const { t } = useTranslation('placement', { lng: 'ar' })
  const { state } = useLocation()
  const coursePath = courseReturnPath(state?.course)
  const format = new Intl.NumberFormat('ar', { maximumFractionDigits: 2, numberingSystem: 'latn' })
  const count = result.correct_answers_count
  const courses = result.recommended_courses ?? []
  const level = result.level?.name

  return (
    <div className="mx-auto grid max-w-5xl gap-6">
      <Card className="grid justify-items-center gap-3 py-8 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-surface-hover text-primary">
          <Award size={30} aria-hidden="true" />
        </span>
        <h1 className="text-2xl sm:text-3xl">{t('result.title')}</h1>
        {level && <p className="text-2xl font-bold text-primary">{t('levels.' + level, { defaultValue: level })}</p>}
        {count != null && <p>{t('result.correct', { correct: format.format(count) })}</p>}
        {result.attempt?.score != null && <p className="text-muted">{t('result.score', { score: format.format(result.attempt.score) })}</p>}
        <p className="max-w-md text-sm text-muted">{t('result.saved')}</p>
        {coursePath && (
          <Link to={coursePath} className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary underline-offset-4 hover:underline">
            {t('result.returnCourse')} <ArrowRight size={18} className="rtl:rotate-180" aria-hidden="true" />
          </Link>
        )}
      </Card>

      <section className="grid gap-4" aria-labelledby="placement-recommendations">
        <h2 id="placement-recommendations" className="text-xl">{t('result.recommended')}</h2>
        {courses.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {courses.map(course => <CourseCard key={course.id} course={course} language="ar" />)}
          </div>
        ) : <p className="text-muted">{t('result.empty')}</p>}
        <Link to="/courses" className="inline-flex min-h-11 w-fit items-center gap-2 font-semibold text-primary hover:underline">
          {t('public:hero.courses')} <ArrowRight size={18} aria-hidden="true" className="rtl:rotate-180" />
        </Link>
      </section>
    </div>
  )
}
