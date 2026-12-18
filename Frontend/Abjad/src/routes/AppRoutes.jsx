import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import HomePage from "../features/public/pages/HomePage";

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


    return (
        <Routes>

            {/* Public Routes */}
            <Route element={<PublicLayout destinations={{ home: "/" }} />}>

                <Route
                    index
                    element={<HomePage />}
                />

            </Route>

            {/* Temporary instructor UI during development */}
            {import.meta.env.DEV && (
                <Route
                    path="/instructor/*"
                    element={<InstructorRoutes />}
                />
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
