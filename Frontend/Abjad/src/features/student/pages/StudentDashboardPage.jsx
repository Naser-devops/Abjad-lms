import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BookOpen, CircleCheck, TrendingUp, Layers } from 'lucide-react'

import api from '../../../api/axios'
import PageHeader from '../../../components/common/PageHeader'
import StatCard from '../../../components/common/StatCard'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import RecentQuizResults from '../components/RecentQuizResults'
import CourseCard from '../components/CourseCard'
import EmptyState from '../../../components/feedback/EmptyState'

export default function StudentDashboardPage() {

  const { t } = useTranslation('navigation')
  const pageTitle = t('dashboard')

  const [dashboard, setDashboard] = useState({})
  const [loading, setLoading] = useState(true)
  const [errorKey, setErrorKey] = useState('')

  useEffect(() => {

    async function loadDashboard() {

      try {

        const response = await api.get('/api/student/dashboard')

        setDashboard(response.data.data)

      } catch (error) {

        if (error.status === 401) {
          setErrorKey('validation:studentSignIn')
        } else {
          setErrorKey('validation:failed')
        }

      } finally {

        setLoading(false)

      }

    }

    loadDashboard()

  }, [])

  let progressText = '—'

  if (typeof dashboard.overall_learning_progress === 'number') {
    progressText = dashboard.overall_learning_progress + '%'
  }

  let levelText = '—'

  if (dashboard.level) {

    const name = dashboard.level.name

    levelText = t('common:levelNames.' + name, name)

  }

  const recommendations = dashboard.recommended_courses || []

  return (

    <div className="space-y-6">

      <PageHeader title={pageTitle} />

      {errorKey && (
        <ErrorMessage>{t(errorKey)}</ErrorMessage>
      )}

      {/* Learning Statistics */}

      <div className="grid gap-4 sm:grid-cols-2 wide:grid-cols-4">

        <StatCard
          className="ink"
          icon={<BookOpen size={20} />}
          label={t('courses')}
          value={dashboard.enrolled_courses}
          loading={loading}
        />

        <StatCard
          icon={<CircleCheck size={20} />}
          label={t('common:completedCourses')}
          value={dashboard.completed_courses}
          loading={loading}
        />

        <StatCard
          icon={<TrendingUp size={20} />}
          label={t('common:progress')}
          value={progressText}
          loading={loading}
        />

        <StatCard
          icon={<Layers size={20} />}
          label={t('common:currentLevel')}
          value={levelText}
          loading={loading}
        />

      </div>

      {/* Recent Quiz Results */}

      {!errorKey && (

        <RecentQuizResults
          results={dashboard.recent_quiz_results}
          loading={loading}
        />

      )}

      {/* Recommended Courses */}

      {!loading && !errorKey && (

        <section className="space-y-4">

          <h2 className="text-xl">
            {t('common:recommendedCourses')}
          </h2>

          {recommendations.length === 0 && (
            <EmptyState title={t('common:noRecommendations')} />
          )}

          <div className="grid gap-4 sm:grid-cols-2 wide:grid-cols-3">

            {recommendations.map(function (course) {

              return (

                <CourseCard
                  key={course.id}
                  course={course}
                  level={levelText}
                />

              )

            })}

          </div>

        </section>

      )}

    </div>

  )
}