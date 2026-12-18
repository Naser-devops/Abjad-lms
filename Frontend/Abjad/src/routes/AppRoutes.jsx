import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { useTranslation } from "react-i18next";
import AdminRoutes from "./AdminRoutes";

// Layouts
import PublicLayout from "../layouts/PublicLayout";

// Shared Components
import Loader from "../components/feedback/Loader";

// Instructor Routes
import InstructorRoutes from "./InstructorRoutes";

// Design preview is available only in development
const Preview = import.meta.env.DEV
    ? lazy(() => import("../preview/DesignPreview"))
    : null;




function AppRoutes() {

    const { t } = useTranslation();

    return (
        <Routes>

            {/* Public Routes */}
            <Route element={<PublicLayout />}>

                <Route
                    index
                    element={<h1>{t("system")}</h1>}
                />

            </Route>

            {/* Temporary instructor UI during development */}
            {import.meta.env.DEV && (
                <Route
                    path="/instructor/*"
                    element={<InstructorRoutes />}
                />
            )}

{/* Temporary admin UI during development */}
{import.meta.env.DEV && (
    <Route path="/admin/*" element={<AdminRoutes />} />
)}


            {/* Design System Preview */}
            {Preview && (
                <Route
                    path="/__design/*"
                    element={
                        <Suspense fallback={<Loader />}>
                            <Preview />
                        </Suspense>
                    }
                />
            )}

        </Routes>
    );
}

export default AppRoutes;