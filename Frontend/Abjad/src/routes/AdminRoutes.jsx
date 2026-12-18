import { Routes, Route, Navigate } from "react-router-dom";
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { signOut } from "../features/auth/authApi";
import { rememberSessionRole, signedOut } from "../features/auth/authSlice";
import ErrorMessage from "../components/feedback/ErrorMessage";
import ReportsPage from "../features/admin/reports/pages/ReportsPage";
// Layout
import AdminLayout from "../layouts/AdminLayout";
// Pages
import DashboardPage from "../features/admin/dashboard/pages/DashboardPage";
import AllUsersPage from "../features/admin/users/pages/AllUsersPage";
import StudentsPage from "../features/admin/users/pages/StudentsPage";
import InstructorsPage from "../features/admin/users/pages/InstructorsPage";
import InstructorApplicationsPage from "../features/admin/users/pages/InstructorApplicationsPage";
import LevelsPage from "../features/admin/levels/pages/LevelsPage";
import CoursesPage from "../features/admin/courses/pages/CoursesPage";
import EnrollmentsPage from "../features/admin/enrollments/pages/EnrollmentsPage";
import PaymentsPage from "../features/admin/payments/pages/PaymentsPage";
import PlansPage from "../features/admin/plans/pages/PlansPage";

function AdminRoutes() {

    const dispatch = useDispatch();
    const { t } = useTranslation("auth");
    const name = useSelector(state => state.auth.account?.name);
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);

    async function logout() {
        if (busy) return;
        setBusy(true);
        setFailed(false);
        try {
            await signOut("admin");
            rememberSessionRole(null);
            dispatch(signedOut());
        } catch (error) {
            if (error.response?.status !== 401) setFailed(true);
        } finally {
            setBusy(false);
        }
    }

    const account = failed
        ? <ErrorMessage>{t("logoutError")}</ErrorMessage>
        : <span className="max-w-40 truncate">{busy ? t("common:loading") : name}</span>;

    const destinations = {
        dashboard: "/admin/dashboard",
        all: "/admin/users",
        students: "/admin/students",
        instructors: "/admin/instructors",
        applications: "/admin/applications",
        levels: "/admin/levels",
        catalog: "/admin/courses",
        enrollments: "/admin/enrollments",
        payments: "/admin/payments",
        plans: "/admin/plans",
        analysis: "/admin/reports",
    };

    return (
        <Routes>
            <Route element={<AdminLayout destinations={destinations} onLogout={logout} account={account} />}>
                <Route index element={<Navigate to="dashboard" replace />} />

                <Route path="dashboard" element={<DashboardPage />} />

                {/* Users */}
                <Route path="users" element={<AllUsersPage />} />
                <Route path="students" element={<StudentsPage />} />
                <Route path="instructors" element={<InstructorsPage />} />
                <Route path="applications" element={<InstructorApplicationsPage />} />
                <Route path="levels" element={<LevelsPage />} />
                <Route path="courses" element={<CoursesPage />} />
                <Route path="enrollments" element={<EnrollmentsPage />} />
                <Route path="payments" element={<PaymentsPage />} />
                <Route path="plans" element={<PlansPage />} />
                <Route path="reports" element={<ReportsPage />} />
                <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
            </Route>
        </Routes>
    );
}

export default AdminRoutes;
