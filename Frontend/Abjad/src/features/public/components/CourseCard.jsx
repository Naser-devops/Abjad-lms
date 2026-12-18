import { BookOpen } from 'lucide-react'
import Badge from '../../../components/common/Badge'
import Card from '../../../components/common/Card'

export default function CourseCard({ course }) {
  return (
    <Card className="flex flex-col">
      <div className="mb-4 flex items-center gap-2">
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-surface-hover text-primary">
          <BookOpen size={20} aria-hidden="true" />
        </span>
        {course.level && <Badge>{course.level.name}</Badge>}
        {course.category && <Badge>{course.category.name}</Badge>}
      </div>
      <h3 className="text-xl" dir="auto">{course.title}</h3>
      {course.description && <p className="mt-2 line-clamp-3 text-muted" dir="auto">{course.description}</p>}
      {course.instructor?.name && <p className="mt-auto pt-4 text-sm text-muted" dir="auto">{course.instructor.name}</p>}
    </Card>
  )
}
