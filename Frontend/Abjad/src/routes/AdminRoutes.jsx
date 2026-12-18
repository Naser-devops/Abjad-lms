import { Routes, Route, Navigate } from "react-router-dom";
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
    };



return (
    <Routes>
        <Route element={<AdminLayout destinations={destinations} />}>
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
        </Route>

        
    </Routes>
);

}


export default AdminRoutes;
