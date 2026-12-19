import { useTranslation } from 'react-i18next'
import { BookOpen, GraduationCap, ListChecks, UserCheck } from 'lucide-react'
import StatCard from '../../../../components/common/StatCard'

export default function DashboardStats({ data, loading }) {
  const { t } = useTranslation('adminDashboard')
  const stats = [
    { label: t('totalStudents'), value: data?.total_students, icon: GraduationCap },
    { label: t('common:dashboardUi.approvedInstructors'), value: data?.approved_instructors, icon: UserCheck },
    { label: t('common:dashboardUi.publishedCourses'), value: data?.published_courses, icon: BookOpen },
    { label: t('totalEnrollments'), value: data?.total_enrollments, icon: ListChecks },
  ]

  return <div className="dashboard-stats">
    {stats.map(({ label, value, icon: Icon }) => <StatCard key={label} label={label}
      value={value} loading={loading} icon={<Icon size={20} />} />)}
  </div>
}
