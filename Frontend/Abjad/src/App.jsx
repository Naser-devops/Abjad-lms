import { Toaster } from 'react-hot-toast'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import AppRoutes from './routes/AppRoutes'
import RoutePageContext from './routes/RoutePageContext'

function AppShell() {
  const { i18n } = useTranslation()
  return <>
    <AppRoutes />
    <RoutePageContext />
    <Toaster position={i18n.dir() === 'rtl' ? 'top-left' : 'top-right'}
      containerStyle={{ zIndex: 'var(--layer-toast)' }}
      toastOptions={{
        style: { color: 'var(--color-text)', background: 'var(--color-surface-elevated)' },
        success: { iconTheme: { primary: 'var(--color-success)', secondary: 'var(--color-surface)' } },
        error: { iconTheme: { primary: 'var(--color-error)', secondary: 'var(--color-surface)' } },
      }} />
  </>
}

const router = createBrowserRouter([{ path: "*", element: <AppShell /> }])

export default function App() {
  return <RouterProvider router={router} />
}
