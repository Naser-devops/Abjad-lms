import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import AdminRoutes from "./AdminRoutes";
import AdminLoginPage from "../features/admin/login/pages/AdminLoginPage";
import HomePage from "../features/public/pages/HomePage";
import CoursesPage from "../features/public/pages/CoursesPage";
import CourseDetailsPage from "../features/public/pages/CourseDetailsPage";
import CategoriesPage from "../features/public/pages/CategoriesPage";
import AboutPage from "../features/public/pages/AboutPage";
import ContactPage from "../features/public/pages/ContactPage";
import FaqPage from "../features/public/pages/FaqPage";
import PrivacyPage from "../features/public/pages/PrivacyPage";
import TermsPage from "../features/public/pages/TermsPage";
import NotFoundPage from "../features/public/pages/NotFoundPage";
import AccessDeniedPage from "../features/public/pages/AccessDeniedPage";
import MaintenancePage from "../features/public/pages/MaintenancePage";
import HomeFooterLinks from "../features/public/components/HomeFooterLinks";

// Layouts
import PublicLayout from "../layouts/PublicLayout";

// Shared Components
import Loader from "../components/feedback/Loader";

// Instructor Routes
import InstructorRoutes from "./InstructorRoutes";

// Student pages
import StudentLayout from "../layouts/StudentLayout";
import StudentDashboardPage from "../features/student/pages/StudentDashboardPage";
import ExploreCoursesPage from "../features/student/pages/ExploreCoursesPage";
import MyCoursesPage from "../features/student/pages/MyCoursesPage";
import CoursePlayerPage from "../features/student/pages/CoursePlayerPage";

const studentLinks = {
    dashboard: "/student/dashboard",
    browse: "/student/explore-courses",
    courses: "/student/my-courses",
};

// Design preview is available only in development
const Preview = import.meta.env.DEV
    ? lazy(() => import("../preview/DesignPreview"))
    : null;




function AppRoutes() {


    return (
        <Routes>

            <Route path="/admin/login" element={<AdminLoginPage />} />

            {/* Public Routes */}
            <Route element={<PublicLayout destinations={{ home: "/", browse: "/courses", categories: "/categories" }} footer={<HomeFooterLinks />} />}>

                <Route
                    index
                    element={<HomePage />}
                />
                <Route path="courses" element={<CoursesPage />} />
                <Route path="courses/:courseId" element={<CourseDetailsPage />} />
                <Route path="categories" element={<CategoriesPage />} />
                <Route path="about" element={<AboutPage />} />
                <Route path="contact" element={<ContactPage />} />
                <Route path="faq" element={<FaqPage />} />
                <Route path="privacy-policy" element={<PrivacyPage />} />
                <Route path="terms-and-conditions" element={<TermsPage />} />
                <Route path="access-denied" element={<AccessDeniedPage />} />
                <Route path="maintenance" element={<MaintenancePage />} />
                <Route path="*" element={<NotFoundPage />} />

            </Route>

            {/* Student Routes */}
            <Route element={<StudentLayout destinations={studentLinks} />}>
                <Route
                    path={studentLinks.dashboard}
                    element={<StudentDashboardPage />}
                />
                <Route
                    path={studentLinks.browse}
                    element={<ExploreCoursesPage />}
                />
                <Route
                    path={studentLinks.courses}
                    element={<MyCoursesPage browsePath={studentLinks.browse} />}
                />
                <Route
                    path={studentLinks.courses + "/:enrollmentId/play"}
                    element={<CoursePlayerPage coursesPath={studentLinks.courses} />}
                />
            </Route>

            {/* Temporary instructor UI during development */}
            <Route

                path="/instructor/*"

                element={<InstructorRoutes />}

            />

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
