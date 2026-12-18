import { Routes, Route, Navigate } from "react-router-dom";
// Layout
import AdminLayout from "../layouts/AdminLayout";
// Pages
import DashboardPage from "../features/admin/dashboard/pages/DashboardPage";

import AllUsersPage from "../features/admin/users/pages/AllUsersPage";

function AdminRoutes() {

    const destinations = {
        dashboard: "/admin/dashboard",
        all: "/admin/users",
    };



return (
    <Routes>
        <Route element={<AdminLayout destinations={destinations} />}>
            <Route index element={<Navigate to="dashboard" replace />} />

            <Route path="dashboard" element={<DashboardPage />} />

            {/* Users */}
            <Route path="users" element={<AllUsersPage />} />

        </Route>
    </Routes>
);

}


export default AdminRoutes;