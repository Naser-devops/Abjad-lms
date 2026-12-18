import { useTranslation } from 'react-i18next';
import { BookOpen, Users, GraduationCap, ClipboardList, Wallet, UserCheck } from 'lucide-react';
import StatCard from '../../../../components/common/StatCard';


function DashboardStats({ data, loading }) {

const { t } = useTranslation('adminDashboard');

    const stats = [
    {
        label: t('totalUsers'),
        value: data?.stats?.total_users,
        icon: Users,
    },
    {
        label: t('totalStudents'),
        value: data?.stats?.total_students,
        icon: GraduationCap,
    },
    {
        label: t('totalInstructors'),
        value: data?.stats?.total_instructors,
        icon: UserCheck,
    },
    {
        label: t('totalCourses'),
        value: data?.stats?.total_courses,
        icon: BookOpen,
    },
    {
        label: t('totalEnrollments'),
        value: data?.stats?.total_enrollments,
        icon: ClipboardList,
    },
    {
        label: t('confirmedRevenue'),
        value: data?.stats?.confirmed_revenue,
        icon: Wallet,
    },
];




return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat) => (
            <StatCard
                key={stat.label}
                label={stat.label}
                value={stat.value}
icon={<stat.icon size={20} />} 
               loading={loading}
            />
        ))}
    </div>
);

}

export default DashboardStats;