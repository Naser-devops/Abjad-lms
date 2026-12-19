import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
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
import SessionExpiredPage from "../features/auth/pages/SessionExpiredPage";
import AuthActions from "../features/auth/components/AuthActions";
import SessionLoader from "../features/auth/components/SessionLoader";

// Layouts
import PublicLayout from "../layouts/PublicLayout";
import AuthLayout from "../layouts/AuthLayout";
import StudentLayout from "../layouts/StudentLayout";
import GuestRoute from "./GuestRoute";
import ProtectedRoute from "./ProtectedRoute";

// Shared Components
import Loader from "../components/feedback/Loader";

const AdminLoginPage = lazy(() => import("../features/admin/login/pages/AdminLoginPage"));
const AdminRoutes = lazy(() => import("./AdminRoutes"));

const HomePage = lazy(() => import("../features/public/pages/HomePage"));
const AccountPage = lazy(() => import("../features/auth/pages/AccountPage"));
const InstructorRoutes = lazy(() => import("./InstructorRoutes"));
const InstructorsPage = lazy(() => import("../features/public/pages/InstructorsPage"));
const TutorPage = lazy(() => import("../features/public/pages/TutorPage"));
const InstructorProfilePage = lazy(() => import("../features/public/pages/InstructorProfilePage"));
const StudentDashboardPage = lazy(() => import("../features/student/pages/StudentDashboardPage"));
const ExploreCoursesPage = lazy(() => import("../features/student/pages/ExploreCoursesPage"));
const MyCoursesPage = lazy(() => import("../features/student/pages/MyCoursesPage"));
const CoursePlayerPage = lazy(() => import("../features/student/pages/CoursePlayerPage"));
const PlacementTestPage = lazy(() => import("../features/student/pages/PlacementTestPage"));
const PlacementResultPage = lazy(() => import("../features/student/pages/PlacementResultPage"));
const LevelExamPage = lazy(() => import("../features/student/pages/LevelExamPage"));
const MyQuizzesPage = lazy(() => import("../features/student/pages/MyQuizzesPage"));
const TakeQuizPage = lazy(() => import("../features/student/pages/TakeQuizPage"));
const QuizResultsPage = lazy(() => import("../features/student/pages/QuizResultsPage"));
const StudentProfilePage = lazy(() => import("../features/student/pages/StudentProfilePage"));
const AccountSettingsPage = lazy(() => import("../features/student/pages/AccountSettingsPage"));
const CheckoutPage = lazy(() => import("../features/student/pages/CheckoutPage"));
const SubscriptionPlansPage = lazy(() => import("../features/student/pages/SubscriptionPlansPage"));
const MySubscriptionPage = lazy(() => import("../features/student/pages/MySubscriptionPage"));
const PaymentHistoryPage = lazy(() => import("../features/student/pages/PaymentHistoryPage"));
const CourseReviewsPage = lazy(() => import("../features/student/pages/CourseReviewsPage"));

const studentDestinations = {
    dashboard: "/student/dashboard",
    browse: "/student/explore-courses",
    courses: "/student/my-courses",
    placement: "/student/placement-test",
    ai: "/student/ai-tutor",
    myQuizzes: "/student/quizzes",
    levelExam: "/student/level-exam",
    profile: "/student/profile",
    subscriptions: "/student/subscription",
    payments: "/student/payments",
};

// Design preview is available only in development
const Preview = import.meta.env.DEV
    ? lazy(() => import("../preview/DesignPreview"))
    : null;

function AppRoutes() {
    const { state } = useLocation();
    return (
        <>
        <SessionLoader />
        <Suspense fallback={<Loader />}>
        <Routes>

            {/* Public Routes */}
            <Route element={<PublicLayout destinations={{ home: "/", browse: "/courses", categories: "/categories", instructors: "/instructors", ai: "/ai-tutor" }} account={<AuthActions studentPath={studentDestinations.placement} />} footer={<HomeFooterLinks />} />}>

                <Route
                    index
                    element={<HomePage />}
                />
                <Route path="courses" element={<CoursesPage />} />
                <Route path="courses/:courseId" element={<CourseDetailsPage />} />
                <Route path="categories" element={<CategoriesPage />} />
                <Route path="instructors" element={<InstructorsPage />} />
                <Route path="instructors/:instructorId" element={<InstructorProfilePage />} />
                <Route element={<ProtectedRoute role="student" />}>
                    <Route path="ai-tutor" element={<TutorPage />} />
                </Route>
                <Route path="about" element={<AboutPage />} />
                <Route path="contact" element={<ContactPage />} />
                <Route path="faq" element={<FaqPage />} />
                <Route path="privacy-policy" element={<PrivacyPage />} />
                <Route path="terms-and-conditions" element={<TermsPage />} />
                <Route path="access-denied" element={<AccessDeniedPage />} />
                <Route path="maintenance" element={<MaintenancePage />} />
                <Route path="session-expired" element={<SessionExpiredPage />} />
                <Route path="*" element={<NotFoundPage />} />

            </Route>

            <Route element={<AuthLayout />}>
                <Route element={<GuestRoute />}>
                    <Route path="/admin/login" element={<AdminLoginPage />} />
                    <Route path="login" element={<AccountPage key="login" />} />
                    <Route path="register" element={<AccountPage key="register" registration />} />
                </Route>
            </Route>

            <Route path="/instructor/*" element={<InstructorRoutes />} />

            <Route element={<ProtectedRoute role="student" />}>
                <Route path="student" element={<StudentLayout destinations={studentDestinations} sidebarAccount={<AuthActions sidebar />} />}>
                    <Route index element={<Navigate to={studentDestinations.placement} replace />} />
                    <Route path="placement" element={<Navigate to={studentDestinations.placement} replace state={state} />} />
                    <Route path="dashboard" element={<StudentDashboardPage />} />
                    <Route path="explore-courses" element={<ExploreCoursesPage />} />
                    <Route path="my-courses" element={<MyCoursesPage browsePath={studentDestinations.browse} />} />
                    <Route path="my-courses/:enrollmentId/play" element={<CoursePlayerPage coursesPath={studentDestinations.courses} />} />
                    <Route path="placement-test" element={<PlacementTestPage />} />
                    <Route path="ai-tutor" element={<TutorPage />} />
                    <Route path="placement-test/result" element={<PlacementResultPage />} />
                    <Route path="quizzes" element={<MyQuizzesPage />} />
                    <Route path="level-exam" element={<LevelExamPage />} />
                    <Route path="courses/:courseId/quizzes/:quizId" element={<TakeQuizPage />} />
                    <Route path="courses/:courseId/quizzes/:quizId/results" element={<QuizResultsPage />} />
                    <Route path="profile" element={<StudentProfilePage />} />
                    <Route path="settings" element={<AccountSettingsPage />} />
                    <Route path="subscription" element={<MySubscriptionPage />} />
                    <Route path="checkout/:attempt" element={<CheckoutPage />} />
                    <Route path="plans" element={<SubscriptionPlansPage />} />
                    <Route path="payments" element={<PaymentHistoryPage />} />
                    <Route path="my-courses/:enrollmentId/reviews" element={<CourseReviewsPage />} />
                </Route>
            </Route>

            <Route element={<ProtectedRoute role="admin" />}>
                <Route path="/admin/*" element={<AdminRoutes />} />
            </Route>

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
        </Suspense>
        </>
    );
}

export default AppRoutes;
