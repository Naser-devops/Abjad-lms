import { useState } from 'react'
import { BookOpen } from 'lucide-react'
import Card from '../../../components/common/Card'
import api from '../../../api/axios'

export default function CourseCard({ course, level, children }) {

  const [imageError, setImageError] = useState(false)

  let image = course.thumbnail

  if (image && image.startsWith('instructor/')) {
    image = api.getUri({ url: '/storage/' + image })
  }

  return (
    <Card className="flex flex-col gap-3">

      <div className="flex aspect-video items-center justify-center overflow-hidden rounded-md bg-surface-hover text-primary">

        {image && !imageError ? (
          <img
            src={image}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <BookOpen size={36} aria-hidden="true" />
        )}

      </div>

      {level && (
        <p className="text-sm font-semibold text-primary">
          {level}
        </p>
      )}

      <h3 dir="auto" className="text-lg font-semibold text-heading">
        {course.title}
      </h3>

      {course.description && (
        <p dir="auto" className="line-clamp-3 text-sm text-muted">
          {course.description}
        </p>
      )}

      {children}

    </Card>
  )
}