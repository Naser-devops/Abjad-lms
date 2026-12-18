import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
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
import PlacementTestPage from "../features/student/pages/PlacementTestPage";
import PlacementResultPage from "../features/student/pages/PlacementResultPage";
import MyQuizzesPage from "../features/student/pages/MyQuizzesPage";
import TakeQuizPage from "../features/student/pages/TakeQuizPage";
import QuizResultsPage from "../features/student/pages/QuizResultsPage";
import StudentProfilePage from "../features/student/pages/StudentProfilePage";
import AccountSettingsPage from "../features/student/pages/AccountSettingsPage";
import SubscriptionPlansPage from "../features/student/pages/SubscriptionPlansPage";
import MySubscriptionPage from "../features/student/pages/MySubscriptionPage";
import PaymentHistoryPage from "../features/student/pages/PaymentHistoryPage";
import CourseReviewsPage from "../features/student/pages/CourseReviewsPage";

const studentLinks = {
    dashboard: "/student/dashboard",
    browse: "/student/explore-courses",
    courses: "/student/my-courses",
    placement: "/student/placement-test",
    myQuizzes: "/student/quizzes",
    profile: "/student/profile",
    subscriptions: "/student/subscription",
    payments: "/student/payments",
};

// Design preview is available only in development
const Preview = import.meta.env.DEV
    ? lazy(() => import("../preview/DesignPreview"))
    : null;

function AppRoutes() {


    return (
        <Routes>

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
                <Route path={studentLinks.placement} element={<PlacementTestPage />} />
                <Route path={studentLinks.placement + "/result"} element={<PlacementResultPage />} />
                <Route path={studentLinks.myQuizzes} element={<MyQuizzesPage />} />
                <Route path="/student/courses/:courseId/quizzes/:quizId" element={<TakeQuizPage />} />
                <Route path="/student/courses/:courseId/quizzes/:quizId/results" element={<QuizResultsPage />} />
                <Route path={studentLinks.profile} element={<StudentProfilePage />} />
                <Route path="/student/settings" element={<AccountSettingsPage />} />
                <Route path={studentLinks.subscriptions} element={<MySubscriptionPage />} />
                <Route path="/student/plans" element={<SubscriptionPlansPage />} />
                <Route path={studentLinks.payments} element={<PaymentHistoryPage />} />
                <Route path={studentLinks.courses + "/:enrollmentId/reviews"} element={<CourseReviewsPage />} />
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
