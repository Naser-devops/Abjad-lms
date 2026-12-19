import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import { BookOpen, ClipboardList, Plus, Users } from 'lucide-react'
import PageHeader from '../../../../components/common/PageHeader'
import Button from '../../../../components/common/Button'
import ErrorMessage from '../../../../components/feedback/ErrorMessage'
import DashboardStats from '../components/DashboardStats'
import EnrollmentChart from '../components/EnrollmentChart'
import RecentCourses from '../components/RecentCourses'
import RecentReviews from '../components/RecentReviews'
import AIShortcut from '../components/AIShortcut'
import { fetchDashboard } from '../dashboardSlice'
import { clearInstructor } from '../../../auth/instructor/instructorAuthSlice'

export default function DashboardPage() {
  const { t } = useTranslation('dashboard')
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { data, status, error } = useSelector(state => state.dashboard)
  const loading = status === 'idle' || status === 'loading'

  useEffect(() => { dispatch(fetchDashboard()) }, [dispatch])
  useEffect(() => {
    if (error === 401) dispatch(clearInstructor())
  }, [error, dispatch])

  const actions = [
    { label: 'myCourses', to: '/instructor/courses', icon: BookOpen },
    { label: 'manageQuizzes', to: '/instructor/quizzes', icon: ClipboardList },
    { label: 'viewStudents', to: '/instructor/students', icon: Users },
  ]

  return <div className="space-y-4">
    <PageHeader title={t('title')} description={t('description')} actions={
      <Button startIcon={<Plus size={18} />} onClick={() => navigate('/instructor/courses/create')}>{t('createCourse')}</Button>
    } />
    <div className="dashboard-quick-links">
      {actions.map(({ label, to, icon: Icon }) => <Link key={to} className="dashboard-quick-link" to={to}>
        <Icon size={17} />{t('common:dashboardUi.' + label)}
      </Link>)}
    </div>
    {error ? <div className="space-y-3">
      <ErrorMessage>{t('loadingError')}</ErrorMessage>
      <Button variant="outline" onClick={() => dispatch(fetchDashboard())}>{t('management:retry')}</Button>
    </div> : <>
      <DashboardStats data={data} loading={loading} />
      <div className="dashboard-columns">
        <EnrollmentChart enrollments={data?.monthly_enrollments ?? []} loading={loading} />
        <RecentReviews reviews={data?.recent_reviews ?? []} loading={loading} />
      </div>
      <RecentCourses courses={data?.recent_courses ?? []} loading={loading}
        onViewAll={() => navigate('/instructor/courses')}
        onViewCourse={id => navigate(`/instructor/courses/${id}`)} />
      <div className="dashboard-ai-entry"><AIShortcut /></div>
    </>}
  </div>
}
