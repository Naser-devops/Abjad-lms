import { Routes, Route, Navigate } from "react-router-dom";
// Layout
import AdminLayout from "../layouts/AdminLayout";
// Pages
import DashboardPage from "../features/admin/dashboard/pages/DashboardPage";


function AdminRoutes() {

    const destinations = {
        dashboard: "/admin/dashboard",
    };



    return (
    <Routes>

        <Route element={<AdminLayout destinations={destinations} />} >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        </Route>
        

    </Routes>
);
}


export default AdminRoutes;