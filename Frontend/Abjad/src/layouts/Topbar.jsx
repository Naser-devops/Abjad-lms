import { PanelLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import LanguageSwitcher from '../components/common/LanguageSwitcher'
import ThemeToggle from '../components/common/ThemeToggle'
import Button from '../components/common/Button'

export default function Topbar({ compact, onToggle, onOpen, title, notifications, account, search }) {
  const { t } = useTranslation()
  return <header className="flex min-h-topbar flex-wrap items-center justify-between gap-1 border-b border-border bg-surface px-2 md:px-6">
    <div className="flex min-w-0 items-center gap-2">
      <div className="hidden desk:block">
        <Button variant="ghost" size="icon" startIcon={<PanelLeft size={20} />}
          onClick={onToggle} aria-expanded={!compact} aria-label={t(compact ? 'expand' : 'collapse')} />
      </div>
      <Button variant="ghost" size="icon" className="desk:hidden" startIcon={<PanelLeft size={20} />}
        onClick={onOpen} aria-haspopup="dialog" aria-label={t('menu')} />
      <div className="hidden sm:block">{title}</div>
    </div>
    <div className="flex min-w-0 flex-wrap items-center">
      {search}<LanguageSwitcher /><ThemeToggle />{notifications}{account}
    </div>
  </header>
}
