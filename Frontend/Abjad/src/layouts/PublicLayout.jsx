import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Menu } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import navigation from '../config/navigation/publicNavigation'
import Logo from '../components/common/Logo'
import Button from '../components/common/Button'
import Drawer from '../components/common/Drawer'
import ThemeToggle from '../components/common/ThemeToggle'
import LanguageSwitcher from '../components/common/LanguageSwitcher'

export default function PublicLayout({ destinations = {}, account, hero, footer, preview }) {
  const [drawerLocation, setDrawerLocation] = useState(null)
  const location = useLocation()
  const open = drawerLocation === location.key
  const { t } = useTranslation()
  useEffect(() => {
    const wide = matchMedia('(min-width: 79rem)')
    const close = () => setDrawerLocation(null)
    wide.addEventListener('change', close)
    return () => wide.removeEventListener('change', close)
  }, [])
  const links = navigation.filter(key => destinations[key] || preview).map(key => {
    const label = t('navigation:' + key)
    if (!destinations[key]) return <span key={key}>{label}</span>
    return <NavLink key={key} className="site-nav-link" end={key === 'home'}
      to={destinations[key]} onClick={() => setDrawerLocation(null)}>{label}</NavLink>
  })

  return <div className="flex min-h-dvh flex-col">
    <a href="#content" className="skip-link">{t('skip')}</a>
    <header className="site-header border-b border-border bg-surface">
      <div className="wrap flex min-h-(--mobile-header) flex-wrap items-center justify-between gap-1 py-1 md:min-h-header">
        {destinations.home ? <Link to={destinations.home} aria-label={t('navigation:home')}><Logo className="site-logo" /></Link> : <Logo className="site-logo" />}
        <nav aria-label={t('navigation:mainNavigation')} className="hidden flex-wrap items-center gap-1 wide:flex">{links}</nav>
        <div className="flex items-center">
          <LanguageSwitcher /><ThemeToggle />
          <div className="hidden wide:block">{account}</div>
          {(links.length > 0 || account) && <Button size="icon" variant="ghost" aria-label={t('menu')} aria-haspopup="dialog" aria-expanded={open}
            startIcon={<Menu />} className="wide:hidden" onClick={() => setDrawerLocation(location.key)} />}
        </div>
      </div>
    </header>
    <Drawer title={t('navigation:mainNavigation')} open={open} onClose={() => setDrawerLocation(null)}>
      <nav aria-label={t('navigation:mainNavigation')} className="mb-4 grid gap-1">{links}</nav>{open && account}
    </Drawer>
    <main id="content" tabIndex={-1} className="flex-1">
      {hero}
      <div className="wrap public-content"><Outlet /></div>
    </main>
    <footer className="site-footer border-t border-border bg-surface">
      <div className="wrap flex flex-col gap-2 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <Link to="/" aria-label={t('navigation:home')} className="self-start rounded-sm sm:self-auto">
          <Logo />
        </Link>
        {footer}
      </div>
    </footer>
  </div>
}
