import { Routes, Route, Navigate } from "react-router-dom";

// Layout
import InstructorLayout from "../layouts/InstructorLayout";

// Pages
import DashboardPage from "../features/instructor/dashboard/pages/DashboardPage";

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
                    <InstructorLayout destinations={destinations} />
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

            </Route>

        </Routes>
    );
}

export default InstructorRoutes;