import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { Menu } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import navigation from '../config/navigation/publicNavigation'
import Logo from '../components/common/Logo'
import Button from '../components/common/Button'
import Drawer from '../components/common/Drawer'
import ThemeToggle from '../components/common/ThemeToggle'
import LanguageSwitcher from '../components/common/LanguageSwitcher'

export default function PublicLayout({ destinations = {}, account, hero, footer, preview }) {
  const [open, setOpen] = useState(false)
  const { t } = useTranslation()
  useEffect(() => {
    const wide = matchMedia('(min-width: 79rem)')
    const close = () => setOpen(false)
    wide.addEventListener('change', close)
    return () => wide.removeEventListener('change', close)
  }, [])
  const links = navigation.filter(key => destinations[key] || preview).map(key => {
    const label = t('navigation:' + key)
    if (!destinations[key]) return <span key={key}>{label}</span>
    return <NavLink key={key} className="py-3 hover:underline aria-[current=page]:font-bold"
      to={destinations[key]} onClick={() => setOpen(false)}>{label}</NavLink>
  })

  return <div className="flex min-h-dvh flex-col">
    <a href="#content" className="sr-only focus:not-sr-only">{t('skip')}</a>
    <header className="border-b border-border bg-surface">
      <div className="wrap flex min-h-(--mobile-header) flex-wrap items-center justify-between gap-1 md:min-h-header">
        <Logo />
        <nav className="hidden flex-wrap items-center gap-6 wide:flex">{links}</nav>
        <div className="flex items-center">
          <LanguageSwitcher /><ThemeToggle />
          <div className="hidden wide:block">{account}</div>
          {(links.length > 0 || account) && <Button size="icon" variant="ghost" aria-label={t('menu')}
            startIcon={<Menu />} className="wide:hidden" onClick={() => setOpen(true)} />}
        </div>
      </div>
    </header>
    <Drawer title={<Logo />} open={open} onClose={() => setOpen(false)}>
      <nav className="grid gap-4">{links}</nav>{open && account}
    </Drawer>
    <main id="content" tabIndex={-1} className="flex-1">
      {hero}
      <div className="wrap py-8"><Outlet /></div>
    </main>
    <footer className="border-t border-border bg-surface">
      <div className="wrap flex flex-col gap-2 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <Link to="/" aria-label={t('navigation:home')} className="self-start rounded-sm sm:self-auto">
          <Logo />
        </Link>
        {footer}
      </div>
    </footer>
  </div>
}
