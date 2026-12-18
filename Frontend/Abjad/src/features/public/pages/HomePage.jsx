import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { AudioLines, BookOpen, ChartNoAxesColumn, Compass, Layers } from 'lucide-react'
import Avatar from '../../../components/common/Avatar'
import Badge from '../../../components/common/Badge'
import Button from '../../../components/common/Button'
import Card from '../../../components/common/Card'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import Loader from '../../../components/feedback/Loader'
import HomeHero from '../components/HomeHero'
import { getPublicCategories } from '../publicApi'
import { loadHomeCourses } from '../slices/coursesSlice'
import './home.css'

const learningSteps = [
  { id: 'level', Icon: Compass },
  { id: 'lessons', Icon: BookOpen },
  { id: 'practice', Icon: AudioLines },
  { id: 'progress', Icon: ChartNoAxesColumn },
]

export default function HomePage() {
  const { t } = useTranslation('public')
  const dispatch = useDispatch()
  const { items: courses, status: courseStatus } = useSelector(state => state.courses)
  const [categories, setCategories] = useState([])
  const [categoryStatus, setCategoryStatus] = useState('loading')
  const [categoryRetry, setCategoryRetry] = useState(0)

  useEffect(() => {
    dispatch(loadHomeCourses())
  }, [dispatch])

  useEffect(() => {
    const controller = new AbortController()

    getPublicCategories(controller.signal)
      .then(items => {
        setCategories(items)
        setCategoryStatus('success')
      })
      .catch(() => {
        if (!controller.signal.aborted) setCategoryStatus('error')
      })

    return () => controller.abort()
  }, [categoryRetry])

  const publishedCourses = courses.filter(course => course.status === 'published')
  const featuredCourses = publishedCourses.filter(course => course.is_featured)
  const shownCourses = (featuredCourses.length ? featuredCourses : publishedCourses).slice(0, 3)
  const instructors = []

  for (const course of shownCourses) {
    const instructor = course.instructor
    if (instructor?.name && !instructors.some(item => item.id === instructor.id)) {
      instructors.push(instructor)
    }
  }

  function retryCategories() {
    setCategoryStatus('loading')
    setCategoryRetry(count => count + 1)
  }

  return (
    <div className="home-page">
      <HomeHero />

      <section aria-labelledby="home-learning">
        <h2 className="home-section-title" id="home-learning">{t('learning.title')}</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {learningSteps.map(({ id, Icon }) => (
            <Card key={id} className="home-card">
              <span className="home-icon"><Icon size={21} aria-hidden="true" /></span>
              <h3 className="mt-4 text-lg">{t('learning.' + id + '.title')}</h3>
              <p className="mt-1 text-sm text-muted">{t('learning.' + id + '.description')}</p>
            </Card>
          ))}
        </div>
      </section>

      <section id="home-courses" aria-labelledby="home-courses-title" aria-busy={courseStatus === 'loading'}>
        <h2 className="home-section-title" id="home-courses-title">
          {t(featuredCourses.length ? 'courses.featured' : 'courses.latest')}
        </h2>

        {(courseStatus === 'idle' || courseStatus === 'loading') && <Loader />}
        {courseStatus === 'error' && (
          <div className="grid justify-items-start gap-3">
            <ErrorMessage>{t('courses.error')}</ErrorMessage>
            <Button variant="outline" onClick={() => dispatch(loadHomeCourses())}>{t('retry')}</Button>
          </div>
        )}
        {courseStatus === 'success' && shownCourses.length === 0 && (
          <Card><EmptyState title={t('courses.empty')} /></Card>
        )}
        {courseStatus === 'success' && shownCourses.length > 0 && (
          <div className="grid gap-4 md:grid-cols-3">
            {shownCourses.map(course => (
              <Card className="home-card" key={course.id}>
                <div className="mb-4 flex flex-wrap gap-2">
                  {course.level && <Badge>{course.level.name}</Badge>}
                  {course.category && <Badge>{course.category.name}</Badge>}
                </div>
                <h3 className="text-xl" dir="auto">{course.title}</h3>
                {course.description && <p className="mt-2 line-clamp-3 text-muted" dir="auto">{course.description}</p>}
                {course.instructor && <p className="mt-4 text-sm text-muted" dir="auto">{course.instructor.name}</p>}
              </Card>
            ))}
          </div>
        )}
      </section>

      <section id="home-categories" aria-labelledby="home-categories-title" aria-busy={categoryStatus === 'loading'}>
        <h2 className="home-section-title" id="home-categories-title">{t('categories.title')}</h2>

        {categoryStatus === 'loading' && <Loader />}
        {categoryStatus === 'error' && (
          <div className="grid justify-items-start gap-3">
            <ErrorMessage>{t('categories.error')}</ErrorMessage>
            <Button variant="outline" onClick={retryCategories}>{t('retry')}</Button>
          </div>
        )}
        {categoryStatus === 'success' && categories.length === 0 && (
          <Card><EmptyState title={t('categories.empty')} /></Card>
        )}
        {categoryStatus === 'success' && categories.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map(category => (
              <Card className="home-card" key={category.id}>
                <div className="flex items-center gap-3">
                  <span className="home-icon"><Layers size={20} aria-hidden="true" /></span>
                  <h3 className="text-lg" dir="auto">{category.name}</h3>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {courseStatus === 'success' && instructors.length > 0 && (
        <section aria-labelledby="home-instructors">
          <h2 className="home-section-title" id="home-instructors">{t('instructors.title')}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {instructors.map(instructor => (
              <Card className="home-card" key={instructor.id}>
                <div className="flex items-center gap-3">
                  <Avatar name={instructor.name} />
                  <h3 className="text-lg" dir="auto">{instructor.name}</h3>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
