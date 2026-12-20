import { useSelector } from 'react-redux'
import WorkspaceSearch from './WorkspaceSearch'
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
  const selectedCourse = useSelector(state => state.instructorCourses?.selected)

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
  const mainPath = destinations[current]
  const lastCourseSearch = mainPath === '/instructor/courses' ? location.state?.fromCourseSearch : undefined
  const section = { label: title ?? pageTitle, to: mainPath && location.pathname !== mainPath
    ? mainPath + (lastCourseSearch ? '?' + lastCourseSearch : '') : undefined }
  const crumbs = [section]
  if (section.to) {
    const segments = location.pathname.slice(mainPath.length + 1).split('/')
    const [id, resource, , action] = segments
    const isCourse = mainPath === '/instructor/courses' && /^\d+$/.test(id)
    if (isCourse && segments.length > 1) {
      crumbs.push({ label: String(selectedCourse?.id) === id ? selectedCourse.title : t('ux.courseReference', { id }),
        to: mainPath + '/' + id + (resource === 'lessons' ? '?tab=lessons' : '') })
    }
    const step = action ?? segments.at(-1)
    const key = { edit: 'edit', create: 'create', exercises: 'exercises', play: 'play',
      reviews: 'reviews', result: 'results', results: 'results' }[step] ?? 'details'
    const courseTitle = isCourse && String(selectedCourse?.id) === id ? selectedCourse.title : null
    crumbs.push({ label: isCourse && segments.length === 1 && courseTitle ? courseTitle : t('ux.step_' + key) })
  }
  const sidebar = { roleLabel, navigation, destinations, onLogout, sidebarAccount, onExpand: () => changeWidth(false), preview, homePath }
  const drawerLogo = homePath ? <Link to={homePath} aria-label={t('navigation:home')}><Logo /></Link> : <Logo />
  const drawerOpen = drawerLocation === location.key

  return <div className="dashboard-workspace" data-role={roleLabel}>
    <a href="#workspace" className="skip-link">{t('skip')}</a>
    <aside className={`dashboard-rail rail ${compact ? 'is-compact' : ''}`}>
      <Sidebar compact={compact} {...sidebar} />
    </aside>
    <Drawer open={drawerOpen} onClose={() => setDrawerLocation(null)}
      className="dashboard-drawer" size="sidebar" title={drawerLogo} aria-label={t('navigation:mainNavigation')}>
      <Sidebar mobile {...sidebar} />
    </Drawer>
    <div className="dashboard-content">
      <Topbar compact={compact} drawerOpen={drawerOpen} onToggle={() => changeWidth(!compact)} onOpen={() => setDrawerLocation(location.key)}
        roleLabel={roleLabel} crumbs={crumbs} {...slots}
        search={slots.search ?? (roleLabel !== 'student' && <WorkspaceSearch key={roleLabel} role={roleLabel} />)} />
      <main id="workspace" tabIndex={-1} className="dashboard-main">
        <Outlet />
      </main>
    </div>
  </div>
}
