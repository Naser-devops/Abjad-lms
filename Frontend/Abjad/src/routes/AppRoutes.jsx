import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PublicLayout from '../layouts/PublicLayout'
import Loader from '../components/feedback/Loader'

// Vite removes the preview import and route from production.
const Preview = import.meta.env.DEV ? lazy(() => import('../preview/DesignPreview')) : null

export default function AppRoutes() {
  const { t } = useTranslation()
  return <Routes>
    <Route element={<PublicLayout />}>
      <Route index element={<h1>{t('system')}</h1>} />
    </Route>
    {Preview && <Route path="/__design/*" element={<Suspense fallback={<Loader />}><Preview /></Suspense>} />}
  </Routes>
}
