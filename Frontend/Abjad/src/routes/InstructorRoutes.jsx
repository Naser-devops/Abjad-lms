import { useEffect, useState } from "react";
import {
    Routes,
    Route,
    Navigate,
    useNavigate,
} from "react-router-dom";

import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";

// Layouts
import InstructorLayout from "../layouts/InstructorLayout";
import InstructorAuthLayout from "../features/auth/instructor/InstructorAuthLayout";

// Shared Components
import Loader from "../components/feedback/Loader";

// Authentication Pages
import LoginPage from "../features/auth/instructor/pages/LoginPage";
import RegisterPage from "../features/auth/instructor/pages/RegisterPage";
import QuizzesPage from "../features/instructor/management/QuizzesPage";
import QuizDetailsPage from "../features/instructor/management/QuizDetailsPage";
import StudentsPage from "../features/instructor/management/StudentsPage";
import StudentDetailsPage from "../features/instructor/management/StudentDetailsPage";
import ReviewsPage from "../features/instructor/management/ReviewsPage";
import ReportsPage from "../features/instructor/management/ReportsPage";
import NotificationsPage from "../features/instructor/management/NotificationsPage";
import ProfilePage from "../features/instructor/management/ProfilePage";
import ApplicationPage from "../features/instructor/management/ApplicationPage";
import NotificationBell from "../features/instructor/management/NotificationBell";
import { EarningsPage, WithdrawalsPage } from "../features/instructor/management/FinancePages";

// Dashboard Pages
import DashboardPage from "../features/instructor/dashboard/pages/DashboardPage";

import CategoriesPage from "../features/instructor/categories/pages/CategoriesPage";
import CoursesPage from "../features/instructor/courses/pages/CoursesPage";
import CreateCoursePage from "../features/instructor/courses/pages/CreateCoursePage";
import EditCoursePage from "../features/instructor/courses/pages/EditCoursePage";
import CourseDetailsPage from "../features/instructor/courses/pages/CourseDetailsPage";

import CreateLessonPage from "../features/instructor/lessons/pages/CreateLessonPage";
import EditLessonPage from "../features/instructor/lessons/pages/EditLessonPage";
import ExercisesPage from "../features/instructor/exercises/pages/ExercisesPage";

// Route Protection
import InstructorGuard from "../features/auth/instructor/InstructorGuard";
import NotFoundPage from "../features/public/pages/NotFoundPage";
import { readSessionRole, rememberSessionRole, signedIn, signedOut } from "../features/auth/authSlice";

// Authentication API
import {
    getInstructor,
    logoutInstructor,
} from "../features/auth/instructor/instructorAuthApi";

// Redux Actions
import {
    setInstructor,
    clearInstructor,
    setAuthError,
} from "../features/auth/instructor/instructorAuthSlice";

function InstructorRoutes() {

    const dispatch = useDispatch();

    const navigate = useNavigate();

    const { t } = useTranslation("instructorAuth");

    const [checkingSession, setCheckingSession] = useState(true);

    const [loggingOut, setLoggingOut] = useState(false);

    const instructor = useSelector(
        (state) => state.instructorAuth.instructor
    );

    // Available sidebar destinations
    const destinations = {

        dashboard: "/instructor/dashboard",
        categories: "/instructor/categories",
        courses: "/instructor/courses",
        quizzes: "/instructor/quizzes",
        students: "/instructor/students",
        reviews: "/instructor/reviews",
        reports: "/instructor/reports",
        notifications: "/instructor/notifications",
        earnings: "/instructor/earnings",
        withdrawals: "/instructor/withdrawals",
        profile: "/instructor/profile",
        application: "/instructor/application",

    };

    // Restore instructor session on page refresh
    useEffect(() => {

        let active = true;

        async function restoreSession() {

            try {

                const data = await getInstructor();

                if (active) {

                    dispatch(setInstructor(data));

                }

            } catch (error) {

                if (!active) return;

                const status = error.response?.status;

                if (status === 401 || status === 403) {

                    if (readSessionRole() === "instructor") {
                        rememberSessionRole(null);
                        dispatch(signedOut(status === 401 ? "expired" : "denied"));
                    }
                    dispatch(clearInstructor());

                } else {

                    dispatch(setAuthError("sessionError"));

                }

            } finally {

                if (active) {

                    setCheckingSession(false);

                }

            }

        }

        restoreSession();

        // Ignore old requests after component unmount
        return () => {

            active = false;

        };

    }, [dispatch]);

    useEffect(() => {
        if (!checkingSession && instructor) {
            rememberSessionRole("instructor");
            dispatch(signedIn({ account: instructor, role: "instructor" }));
        }
    }, [checkingSession, dispatch, instructor]);

    // Handle instructor logout
    async function handleLogout() {

        if (loggingOut) return;

        setLoggingOut(true);

        try {

            await logoutInstructor();

            rememberSessionRole(null);
            dispatch(signedOut());
            dispatch(clearInstructor());

            toast.success(t("logoutSuccess"));

            navigate("/instructor/login", {
                replace: true,
            });

        } catch (error) {

            // Session may have already expired
            if (error.response?.status === 401) {

                rememberSessionRole(null);
                dispatch(signedOut("expired"));
                dispatch(clearInstructor());

                navigate("/session-expired", {
                    replace: true,
                    state: { role: "instructor" },
                });

            } else {

                toast.error(t("logoutError"));

            }

        } finally {

            setLoggingOut(false);

        }

    }

    // Wait until the session check is complete
    if (checkingSession || loggingOut) {

        return (

            <div className="grid min-h-dvh place-items-center">

                <Loader />

            </div>

        );

    }

    // Determine authenticated instructor destination
    const instructorDestination =

        instructor?.status === "active" &&
        instructor?.can_access_dashboard

            ? "/instructor/dashboard"

            : "/instructor/application";

    return (

        <Routes>

            {/* Authentication Routes */}
            <Route element={<InstructorAuthLayout />}>

                <Route

                    path="login"

                    element={

                        instructor

                            ? <Navigate to={instructorDestination} replace />

                            : <LoginPage />

                    }

                />

                <Route

                    path="register"

                    element={

                        instructor

                            ? <Navigate to={instructorDestination} replace />

                            : <RegisterPage />

                    }

                />

                {instructorDestination !== "/instructor/dashboard" && <Route path="application" element={
                    instructor ? <ApplicationPage onLogout={handleLogout} /> : <Navigate to="/instructor/login" replace />
                } />}

            </Route>

            {/* Protected Instructor Routes */}
            <Route element={<InstructorGuard />}>

                <Route
                    element={
                        <InstructorLayout

                            destinations={destinations}
                            notifications={<NotificationBell />}

                            onLogout={handleLogout}

                        />
                    }
                >

                    <Route

                        index

                        element={<Navigate to="dashboard" replace />}

                    />

                    <Route

                        path="dashboard"

                        element={<DashboardPage />}

                    />

                    <Route path="categories" element={<CategoriesPage />} />
                    <Route path="courses" element={<CoursesPage />} />
                    <Route path="courses/create" element={<CreateCoursePage />} />
                    <Route path="courses/:id" element={<CourseDetailsPage />} />
                    <Route path="courses/:id/edit" element={<EditCoursePage />} />
                    <Route path="courses/:id/lessons/create" element={<CreateLessonPage />} />
                    <Route path="courses/:id/lessons/:lessonId/edit" element={<EditLessonPage />} />
                    <Route path="courses/:id/lessons/:lessonId/exercises" element={<ExercisesPage />} />
                    <Route path="quizzes" element={<QuizzesPage />} />
                    <Route path="quizzes/:courseId/:quizId" element={<QuizDetailsPage />} />
                    <Route path="students" element={<StudentsPage />} />
                    <Route path="students/:studentId" element={<StudentDetailsPage />} />
                    <Route path="reviews" element={<ReviewsPage />} />
                    <Route path="reports" element={<ReportsPage />} />
                    <Route path="notifications" element={<NotificationsPage />} />
                    <Route path="earnings" element={<EarningsPage />} />
                    <Route path="withdrawals" element={<WithdrawalsPage />} />
                    <Route path="profile" element={<ProfilePage />} />
                    <Route path="application" element={<ApplicationPage />} />
                    <Route path="*" element={<NotFoundPage />} />

                </Route>

            </Route>

        </Routes>

    );

}

export default InstructorRoutes;