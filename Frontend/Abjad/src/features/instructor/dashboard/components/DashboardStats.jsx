import { useTranslation } from 'react-i18next'
import { BookOpen, Users, TrendingUp, Star } from 'lucide-react'
import StatCard from '../../../../components/common/StatCard'

export default function DashboardStats({ data, loading }) {
  const { t } = useTranslation('dashboard')
  const progress = data?.student_progress?.percentage
  const rating = data?.average_course_rating
  const stats = [
    { label: t('totalCourses'), value: data?.total_courses, icon: BookOpen },
    { label: t('enrolledStudents'), value: data?.enrolled_students, icon: Users },
    { label: t('studentProgress'), value: progress == null ? null : progress + '%', icon: TrendingUp },
    { label: t('courseRating'), value: rating == null ? null : Number(rating).toFixed(1) + ' / 5', icon: Star },
  ]
  return <div className="dashboard-stats">
    {stats.map(({ label, value, icon: Icon }) => <StatCard key={label} label={label}
      value={value} icon={<Icon size={20} />} loading={loading} />)}
  </div>
}
