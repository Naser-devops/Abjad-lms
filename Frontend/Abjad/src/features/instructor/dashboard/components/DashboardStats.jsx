import { useTranslation } from "react-i18next";

import {
    BookOpen,
    Users,
    TrendingUp,
    Star,
} from "lucide-react";

import StatCard from "../../../../components/common/StatCard";

function DashboardStats({ data, loading = false }) {

    const { t } = useTranslation("dashboard");

    // Prepare progress and rating values
    const progress = data?.student_progress?.percentage;

    const rating = data?.average_course_rating;

    // Dashboard statistics configuration
    const statistics = [

        {
            id: 1,
            label: t("totalCourses"),
            value: data?.total_courses,
            icon: BookOpen,
        },

        {
            id: 2,
            label: t("enrolledStudents"),
            value: data?.enrolled_students,
            icon: Users,
        },

        {
            id: 3,
            label: t("studentProgress"),
            value: progress != null ? `${progress}%` : null,
            icon: TrendingUp,
        },

        {
            id: 4,
            label: t("courseRating"),
            value: rating != null
                ? `${Number(rating).toFixed(1)} / 5`
                : null,
            icon: Star,
        },

    ];

    return (

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

            {statistics.map((stat) => {

                const Icon = stat.icon;

                return (

                    <StatCard
                        key={stat.id}
                        label={stat.label}
                        value={stat.value}
                        loading={loading}
                        icon={
                            <div className="rounded-md bg-surface-hover p-3 text-primary">
                                <Icon size={22} />
                            </div>
                        }
                    />

                );

            })}

        </div>

    );

}

export default DashboardStats;