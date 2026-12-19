import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Drawer from '../components/common/Drawer'
import Logo from '../components/common/Logo'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import '../styles/dashboard.css'

const storageKey = 'abjad-sidebar-compact'

function initialCompact() {
  try { return localStorage.getItem(storageKey) === 'true' } catch { return false }
}

export default function DashboardLayout({
  roleLabel, navigation, destinations = {}, onLogout, sidebarAccount, title, preview, homePath, ...slots
}) {
  const { t } = useTranslation()
  const [compact, setCompact] = useState(initialCompact)
  const [drawerLocation, setDrawerLocation] = useState(null)
  const location = useLocation()

  // Desktop width persists independently of the temporary mobile drawer.
  function changeWidth(next) {
    setCompact(next)
    try { localStorage.setItem(storageKey, String(next)) } catch { /* Session only. */ }
  }

  useEffect(() => {
    const desktop = matchMedia('(min-width: 66rem)')
    const close = () => setDrawerLocation(null)
    desktop.addEventListener('change', close)
    return () => desktop.removeEventListener('change', close)
  }, [])

  const current = Object.entries(destinations)
    .filter(([, path]) => location.pathname === path || location.pathname.startsWith(path + '/'))
    .sort((a, b) => b[1].length - a[1].length)[0]?.[0]
  const pageTitle = current ? t('navigation:' + current)
    : location.pathname.split('/').filter(Boolean).at(-1)?.replaceAll('-', ' ')
  const sidebar = { roleLabel, navigation, destinations, onLogout, sidebarAccount, onExpand: () => changeWidth(false), preview, homePath }
  const drawerLogo = homePath ? <Link to={homePath} aria-label={t('navigation:home')}><Logo /></Link> : <Logo />

  return <div className="dashboard-workspace">
    <a href="#workspace" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-surface">{t('skip')}</a>
    <aside className={`dashboard-rail rail ${compact ? 'is-compact' : ''}`}>
      <Sidebar compact={compact} {...sidebar} />
    </aside>
    <Drawer open={drawerLocation === location.key} onClose={() => setDrawerLocation(null)}
      className="dashboard-drawer" size="sidebar" title={drawerLogo}>
      <Sidebar mobile {...sidebar} />
    </Drawer>
    <div className="dashboard-content">
      <Topbar compact={compact} onToggle={() => changeWidth(!compact)} onOpen={() => setDrawerLocation(location.key)}
        roleLabel={roleLabel} title={title ?? pageTitle} {...slots} />
      <main id="workspace" tabIndex={-1} className="dashboard-main">
        <Outlet />
      </main>
    </div>
  </div>
}
