import { useState } from 'react'
import { ArrowRight, BookOpen } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Badge from '../../../components/common/Badge'
import Card from '../../../components/common/Card'
import getImageUrl from '../../../utils/getImageUrl'

export default function CourseCard({ course, language }) {
  const { t } = useTranslation('public', { lng: language })
  const [failedImage, setFailedImage] = useState(null)
  const thumbnail = getImageUrl(course.thumbnail)

  return (
    <Card className="flex flex-col">
      {thumbnail && failedImage !== thumbnail && (
        <img src={thumbnail} alt="" loading="lazy" className="mb-4 aspect-video w-full rounded-md object-cover"
          onError={() => setFailedImage(thumbnail)} />
      )}
      <div className="mb-4 flex items-center gap-2">
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-surface-hover text-primary">
          <BookOpen size={20} aria-hidden="true" />
        </span>
        {course.level && <Badge>{course.level.name}</Badge>}
        {course.category && <Badge>{course.category.name}</Badge>}
      </div>
      <h3 className="text-xl" dir="auto">{course.title}</h3>
      {course.description && <p className="mt-2 line-clamp-3 text-muted" dir="auto">{course.description}</p>}
      {course.instructor?.name && <p className="pt-4 text-sm text-muted" dir="auto">{course.instructor.name}</p>}
      <div className="mt-auto pt-4">
        <Link
          to={'/courses/' + course.id}
          className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary underline-offset-4 hover:underline"
          aria-label={t('details.viewNamed', { title: course.title })}
        >
          {t('details.view')} <ArrowRight size={17} className="rtl:rotate-180" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  )
}
