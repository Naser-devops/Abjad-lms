import { useState } from 'react'
import { PanelLeft } from 'lucide-react'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import LanguageSwitcher from '../components/common/LanguageSwitcher'
import ThemeToggle from '../components/common/ThemeToggle'
import Button from '../components/common/Button'
import Avatar from '../components/common/Avatar'
import Breadcrumb from '../components/common/Breadcrumb'
import getAvatarUrl from '../utils/getAvatarUrl'

export default function Topbar({ compact, drawerOpen, onToggle, onOpen, roleLabel, crumbs, notifications, account, search }) {
  const { t } = useTranslation()
  const { t: nav } = useTranslation('navigation')
  const user = useSelector(state => roleLabel === 'instructor' ? state.instructorAuth?.instructor : state.auth?.account)
  const [failedImage, setFailedImage] = useState('')
  const image = roleLabel === 'student' ? getAvatarUrl(user?.image) : ''
  const name = user?.name

  return <header className="dashboard-topbar">
    <div className="dashboard-topbar-start">
      <Button variant="ghost" size="icon" className="dashboard-desktop-toggle"
        startIcon={<PanelLeft size={19} className="rtl:rotate-180" />} onClick={onToggle}
        aria-expanded={!compact} aria-label={t(compact ? 'expand' : 'collapse')} />
      <Button variant="ghost" size="icon" className="dashboard-mobile-toggle"
        startIcon={<PanelLeft size={19} className="rtl:rotate-180" />} onClick={onOpen}
        aria-haspopup="dialog" aria-expanded={drawerOpen} aria-label={t('menu')} />
      <span className="dashboard-role">{nav(roleLabel)}</span>
      <div className="dashboard-crumbs">
        <Breadcrumb items={crumbs} /><Breadcrumb className="dashboard-parent-crumb" items={crumbs.filter(item => item.to).slice(-1)} />
      </div>
    </div>
    <div className="dashboard-topbar-actions">
      {search}<LanguageSwitcher /><ThemeToggle />{notifications}
      <div className="dashboard-account" onErrorCapture={() => setFailedImage(image)}>
        <Avatar size={34} name={name} src={failedImage === image ? undefined : image} />
        {account ?? (name && <span className="dashboard-account-name" dir="auto">{name}</span>)}
      </div>
    </div>
  </header>
}
