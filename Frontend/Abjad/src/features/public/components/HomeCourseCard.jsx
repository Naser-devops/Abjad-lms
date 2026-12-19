import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import getImageUrl from '../../../utils/getImageUrl'

export default function HomeCourseCard({ course }) {
  const { t } = useTranslation('public')
  const thumbnail = getImageUrl(course.thumbnail)
  const [failedImage, setFailedImage] = useState(null)

  return (
    <Link
      to={'/courses/' + course.id}
      className="home-course"
      aria-label={t('details.viewNamed', { title: course.title })}
    >
      <div className="home-course-cover" aria-hidden="true">
        {thumbnail && thumbnail !== failedImage ? (
          <img src={thumbnail} alt="" loading="lazy" onError={() => setFailedImage(thumbnail)} />
        ) : (
          <span lang="ar">أ</span>
        )}
      </div>
      <div className="home-course-caption">
        <h3 dir="auto">{course.title}</h3>
        <ArrowRight className="shrink-0 rtl:rotate-180" size={18} aria-hidden="true" />
      </div>
    </Link>
  )
}
