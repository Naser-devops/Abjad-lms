import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Logo from '../components/common/Logo'
import Tooltip from '../components/common/Tooltip'

const roleInitials = { admin: 'AD', instructor: 'IN', student: 'ST' }

function Item({ item, compact, destinations, onExpand, preview }) {
  const { t } = useTranslation('navigation')
  const location = useLocation()
  const { id, icon: Icon, children } = item
  const activeChild = children?.some(key => destinations[key] === location.pathname)
  const [groupOpen, setGroupOpen] = useState(null)
  const expanded = groupOpen ?? Boolean(activeChild)
  const label = id === 'browse' ? t('common:dashboardUi.browseCourses') : t(id)
  const content = <><Icon size={18} aria-hidden />{!compact && <span>{label}</span>}</>
  const props = { className: 'dashboard-nav-item', 'aria-label': compact ? label : undefined }
  let control

  if (children?.length) {
    control = <button type="button" {...props} data-active={activeChild || undefined} aria-expanded={!compact && expanded} onClick={() => {
      if (compact) onExpand()
      setGroupOpen(compact || !expanded)
    }}>{content}{!compact && <ChevronDown size={15} className={expanded ? 'rotate-180 ms-auto' : 'ms-auto'} />}</button>
  } else if (destinations[id]) {
    control = <NavLink {...props} to={destinations[id]}>{content}</NavLink>
  } else if (preview) {
    control = <span {...props} role="link" aria-disabled="true" tabIndex={0}
      aria-current={id === 'dashboard' ? 'page' : undefined}>{content}</span>
  } else return null

  if (compact) return <Tooltip className="block" label={label}>{control}</Tooltip>
  return <>
    {control}
    {expanded && children?.map(key => destinations[key] &&
      <NavLink className="dashboard-nav-item dashboard-nav-child" key={key} to={destinations[key]}>{t(key)}</NavLink>)}
  </>
}

export default function Sidebar({ roleLabel, navigation, compact, mobile, destinations = {}, onLogout, onExpand, sidebarAccount, homePath, ...props }) {
  const { t } = useTranslation()
  const { t: nav } = useTranslation('navigation')
  const logoutItem = navigation.flatMap(group => group.items).find(item => item.id === 'logout')
  const LogoutIcon = logoutItem?.icon

  return <nav aria-label={nav('dashboard')} className={`dashboard-sidebar ${compact ? 'is-compact' : ''}`}>
    {!mobile && <div className="dashboard-brand">
      {homePath ? <Link to={homePath} aria-label={nav('home')}><Logo compact={compact} /></Link> : <Logo compact={compact} />}
    </div>}
    {!compact && <div className="dashboard-workspace-label">
      <span className="dashboard-role-mark" aria-hidden>{roleInitials[roleLabel]}</span>
      <div><strong>{t('dashboardUi.workspace', { role: nav(roleLabel) })}</strong>
        <small>{t('dashboardUi.' + roleLabel)}</small></div>
    </div>}
    <div className="dashboard-nav-groups">
      {navigation.map(group => {
        const visible = group.items.filter(item => item.id !== 'logout' &&
          (props.preview || destinations[item.id] || item.children?.length))
        if (!visible.length) return null
        return <div className="dashboard-nav-group" key={group.title}>
          {!compact && <p>{nav(group.title)}</p>}
          {visible.map(item => <Item key={item.id} item={item} compact={compact} destinations={destinations} onExpand={onExpand} {...props} />)}
        </div>
      })}
    </div>
    {(onLogout || sidebarAccount) && <div className="dashboard-sidebar-footer">
      {onLogout && <button className="dashboard-nav-item" type="button" onClick={onLogout}
        aria-label={compact ? nav('logout') : undefined}>
        {LogoutIcon && <LogoutIcon size={18} aria-hidden />}{!compact && nav('logout')}
      </button>}
      {sidebarAccount}
    </div>}
  </nav>
}
