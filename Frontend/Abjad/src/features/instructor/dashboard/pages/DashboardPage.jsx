import { useTranslation } from "react-i18next";

import { useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";

// Shared Components
import PageHeader from "../../../../components/common/PageHeader";

import Button from "../../../../components/common/Button";

import ErrorMessage from "../../../../components/feedback/ErrorMessage";

// Dashboard Components
import DashboardStats from "../components/DashboardStats";

import EnrollmentChart from "../components/EnrollmentChart";

import RecentCourses from "../components/RecentCourses";

import RecentReviews from "../components/RecentReviews";

import AIShortcut from "../components/AIShortcut";

import { useEffect } from "react";

import { useDispatch, useSelector } from "react-redux";

import { fetchDashboard } from "../dashboardSlice";

import { clearInstructor } from "../../../auth/instructor/instructorAuthSlice";

function DashboardPage() {

    const { t } = useTranslation("dashboard");

    const dispatch = useDispatch();
    const navigate = useNavigate();

// Read dashboard state from Redux
const { data, status, error } = useSelector(
    (state) => state.dashboard
);

// Show loading state while fetching data
const loading = status === "idle" || status === "loading";

// Fetch dashboard data when the page opens
useEffect(() => {

    dispatch(fetchDashboard());

}, [dispatch]);

// Handle expired authentication session
useEffect(() => {

    if (error === 401) {

        dispatch(clearInstructor());

    }

}, [error, dispatch]);

// Retry failed requests
function handleRetry() {

    dispatch(fetchDashboard());

}

    return (

        <div className="space-y-6">

            {/* Page Header */}
            <PageHeader

                title={t("title")}

                description={t("description")}

                actions={

                    <Button
                        startIcon={<Plus size={20} />}
                        onClick={() => navigate("/instructor/courses/create")}
                    >

                        {t("createCourse")}

                    </Button>

                }

            />

            {/* Dashboard Error */}
            {error && (

                <div className="space-y-3">
                    <ErrorMessage>{t("loadingError")}</ErrorMessage>
                    <Button variant="outline" onClick={handleRetry}>{t("management:retry")}</Button>
                </div>

            )}

            {!error && (

                <>

                    {/* Statistics Cards */}
                    <DashboardStats
                        data={data}
                        loading={loading}
                    />

                    {/* Dashboard Main Content */}
                    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

                        {/* Main Column */}
                        <div className="min-w-0 space-y-6 xl:col-span-2">

                            <EnrollmentChart
                                enrollments={data?.monthly_enrollments ?? []}
                                loading={loading}
                            />

                            <RecentCourses
                                courses={data?.recent_courses ?? []}
                                loading={loading}
                                onViewAll={() => navigate("/instructor/courses")}
                                onViewCourse={(id) => navigate(`/instructor/courses/${id}`)}
                            />

                        </div>

                        {/* Secondary Column */}
                        <div className="min-w-0 space-y-6">

                            <AIShortcut />

                            <RecentReviews
                                reviews={data?.recent_reviews ?? []}
                                loading={loading}
                            />

                        </div>

                    </div>

                </>

            )}

        </div>

    );

}

export default DashboardPage;
