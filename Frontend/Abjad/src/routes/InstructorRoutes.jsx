import { Routes, Route, Navigate } from "react-router-dom";

// Layout
import InstructorLayout from "../layouts/InstructorLayout";

// Pages
import DashboardPage from "../features/instructor/dashboard/pages/DashboardPage";
import AuthActions from "../features/auth/components/AuthActions";
import NotFoundPage from "../features/public/pages/NotFoundPage";

function InstructorRoutes() {

    // Available instructor sidebar links
    const destinations = {
        dashboard: "/instructor/dashboard",
    };

    return (
        <Routes>

            {/* Instructor Layout */}
            <Route
                element={
                    <InstructorLayout destinations={destinations} account={<AuthActions />} />
                }
            >

                {/* Default instructor page */}
                <Route
                    index
                    element={<Navigate to="dashboard" replace />}
                />

                {/* Dashboard Page */}
                <Route
                    path="dashboard"
                    element={<DashboardPage />}
                />
                <Route path="*" element={<NotFoundPage />} />

            </Route>

        </Routes>
    );
}

export default InstructorRoutes;
