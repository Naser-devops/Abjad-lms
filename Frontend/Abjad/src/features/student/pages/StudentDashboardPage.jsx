import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { BookOpen, CircleCheck, ClipboardList, Layers, Play, TrendingUp } from 'lucide-react'
import api from '../../../api/axios'
import PageHeader from '../../../components/common/PageHeader'
import StatCard from '../../../components/common/StatCard'
import Card from '../../../components/common/Card'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import EmptyState from '../../../components/feedback/EmptyState'
import RecentQuizResults from '../components/RecentQuizResults'
import CourseCard from '../components/CourseCard'

export default function StudentDashboardPage() {
  const { t } = useTranslation()
  const [dashboard, setDashboard] = useState({})
  const [loading, setLoading] = useState(true)
  const [errorKey, setErrorKey] = useState('')

  useEffect(() => {
    async function loadDashboard() {
      try {
        const response = await api.get('/api/student/dashboard')
        setDashboard(response.data.data)
      } catch (error) {
        setErrorKey(error.status === 401 ? 'validation:studentSignIn' : 'validation:failed')
      } finally {
        setLoading(false)
      }
    }
    loadDashboard()
  }, [])

  const levelName = dashboard.level?.name
  const level = levelName ? t('common:levelNames.' + levelName, { defaultValue: levelName }) : '—'
  const progress = typeof dashboard.overall_learning_progress === 'number' ? dashboard.overall_learning_progress + '%' : '—'
  const courses = dashboard.recent_courses || []
  const nextCourse = courses.find(item => item.status === 'active' && item.course)
  // The dashboard returns up to five submitted attempts, so this is a recent average.
  const scores = (dashboard.recent_quiz_results || []).filter(attempt => attempt.score != null && Number.isFinite(Number(attempt.score)))
  const average = scores.length ? Math.round(scores.reduce((sum, attempt) => sum + Number(attempt.score), 0) / scores.length) + '%' : '—'
  const recommendations = dashboard.recommended_courses || []

  return <div className="space-y-4">
    <PageHeader title={t('dashboardUi.studentTitle')} description={t('dashboardUi.studentDescription')}
      actions={<Link className="dashboard-primary-link" to="/student/explore-courses">
        <BookOpen size={18} />{t('dashboardUi.browseCourses')}
      </Link>} />
    {errorKey ? <ErrorMessage>{t(errorKey)}</ErrorMessage> : <>
      <div className="dashboard-stats">
        <StatCard label={t('dashboardUi.currentLevel')} value={level} icon={<Layers size={20} />} loading={loading} />
        <StatCard label={t('dashboardUi.enrolledCourses')} value={dashboard.enrolled_courses} icon={<BookOpen size={20} />}
          description={!loading && dashboard.completed_courses != null
            ? t('dashboardUi.completedCourses', { count: dashboard.completed_courses }) : undefined} loading={loading} />
        <StatCard label={t('dashboardUi.learningProgress')} value={progress} icon={<TrendingUp size={20} />}
          progress={dashboard.overall_learning_progress} loading={loading} />
        <StatCard label={t('dashboardUi.recentQuizAverage')} value={average} icon={<ClipboardList size={20} />}
          description={!loading && scores.length ? t('dashboardUi.recentScores') : undefined} loading={loading} />
      </div>
      {!loading && nextCourse && <section className="dashboard-learning-banner">
        <div>
          <span className="dashboard-section-label">{t('dashboardUi.continueLearning')}</span>
          <h2 dir="auto">{nextCourse.course.title}</h2>
          <p>{t('dashboardUi.completedLessons')} · {nextCourse.completed_lessons_count ?? '—'}</p>
          <Link className="dashboard-primary-link" to={'/student/my-courses/' + nextCourse.id + '/play'}>
            <Play size={16} />{t('dashboardUi.resumeLesson')}
          </Link>
        </div>
        <span className="dashboard-banner-icon" aria-hidden><BookOpen size={38} /></span>
      </section>}
      {!loading && <div className="dashboard-columns">
        <Card title={t('dashboardUi.courseProgress')} actions={
          <Link className="dashboard-quick-link" to="/student/my-courses">{t('dashboardUi.myCourses')}</Link>
        }>
          {courses.length ? courses.map(item => <div className="dashboard-progress-row" key={item.id}>
            <div className="dashboard-progress-title">
              <strong dir="auto">{item.course?.title || '—'}</strong>
              <span className="text-muted">{t('dashboardUi.completedLessons')} · {item.completed_lessons_count ?? '—'}</span>
            </div>
          </div>) : <EmptyState title={t('noEnrolledCourses')} />}
        </Card>
        <Card title={t('dashboardUi.levelAdvancement')}>
          <div className="flex items-center gap-2 text-heading"><CircleCheck size={18} />{level}</div>
          <p className="mt-2 text-sm text-muted">{t('dashboardUi.levelExamDescription')}</p>
          <Link className="dashboard-quick-link mt-3" to="/student/level-exam">{t('navigation:levelExam')}</Link>
          {!dashboard.placement_test_taken && <Link className="dashboard-quick-link mt-3" to="/student/placement-test">
            {t('navigation:placement')}
          </Link>}
        </Card>
      </div>}
      <RecentQuizResults results={dashboard.recent_quiz_results} loading={loading} />
      {!loading && <section className="space-y-3">
        <h2>{t('common:recommendedCourses')}</h2>
        {!recommendations.length && <EmptyState title={t('common:noRecommendations')} />}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {recommendations.map(course => <CourseCard key={course.id} course={course} level={level} />)}
        </div>
      </section>}
    </>}
  </div>
}
