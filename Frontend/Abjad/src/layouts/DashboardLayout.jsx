import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Drawer from '../components/common/Drawer'
import Logo from '../components/common/Logo'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

const storageKey = 'abjad-sidebar-compact'
function initialCompact() {
  try { return localStorage.getItem(storageKey) === 'true' } catch { return false }
}

export default function DashboardLayout({
  roleLabel, navigation, destinations, onLogout, title, preview, ...slots
}) {
  const { t } = useTranslation()
  const [compact, setCompact] = useState(initialCompact)
  const [open, setOpen] = useState(false)
  const location = useLocation()

  // Desktop width persists independently of the temporary mobile drawer.
  function changeWidth(next) {
    setCompact(next)
    try { localStorage.setItem(storageKey, String(next)) } catch { /* Session only. */ }
  }
  useEffect(() => {
    const desktop = matchMedia('(min-width: 66rem)')
    const close = () => setOpen(false)
    desktop.addEventListener('change', close)
    return () => desktop.removeEventListener('change', close)
  }, [])

  // Reset the transient drawer whenever the router changes location.
  if (open && open !== location.key) setOpen(false)

  const sidebar = { navigation, destinations, onLogout, onExpand: () => changeWidth(false), preview }
  return <div className="flex min-h-dvh">
    <a href="#workspace" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-surface">{t('skip')}</a>
    <aside className={`rail sticky top-0 hidden h-dvh shrink-0 overflow-y-auto desk:block sidebar
      ${compact ? 'w-(--rail)' : 'w-(--sidebar)'}`}>
      <Sidebar compact={compact} {...sidebar} />
    </aside>
    <Drawer open={open === location.key} onClose={() => setOpen(false)} className="sidebar" size="sidebar"
      title={<Logo />}>
      <Sidebar mobile {...sidebar} />
    </Drawer>
    <div className="min-w-0 flex-1">
      <Topbar compact={compact} onToggle={() => changeWidth(!compact)} onOpen={() => setOpen(location.key)}
        title={title ?? t('navigation:' + roleLabel)} {...slots} />
      <main id="workspace" tabIndex={-1} className="mx-auto max-w-[1512px] p-4 md:p-8 wide:px-12">
        <Outlet />
      </main>
    </div>
  </div>
}
