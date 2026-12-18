import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PublicLayout from '../layouts/PublicLayout'
import StudentLayout from '../layouts/StudentLayout'
import StudentDashboardPage from '../features/student/pages/StudentDashboardPage'
import ExploreCoursesPage from '../features/student/pages/ExploreCoursesPage'
import MyCoursesPage from '../features/student/pages/MyCoursesPage'
import CoursePlayerPage from '../features/student/pages/CoursePlayerPage'
import Loader from '../components/feedback/Loader'

// Vite removes the preview import and route from production.
const Preview = import.meta.env.DEV ? lazy(() => import('../preview/DesignPreview')) : null

const studentLinks = {
  dashboard: '/student/dashboard',
  browse: '/student/explore-courses',
  courses: '/student/my-courses',
}

export default function AppRoutes() {
  const { t } = useTranslation()
  return <Routes>
    <Route element={<PublicLayout />}>
      <Route index element={<h1>{t('system')}</h1>} />
    </Route>

    <Route element={<StudentLayout destinations={studentLinks} />}>
      <Route path={studentLinks.dashboard} element={<StudentDashboardPage />} />
      <Route path={studentLinks.browse} element={<ExploreCoursesPage />} />
      <Route
        path={studentLinks.courses}
        element={<MyCoursesPage browsePath={studentLinks.browse} />}
      />
      <Route
        path={studentLinks.courses + '/:enrollmentId/play'}
        element={<CoursePlayerPage coursesPath={studentLinks.courses} />}
      />
    </Route>

    {Preview && <Route path="/__design/*" element={<Suspense fallback={<Loader />}><Preview /></Suspense>} />}
  </Routes>
}
