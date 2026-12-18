import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Logo from '../components/common/Logo'
import Tooltip from '../components/common/Tooltip'

const base = 'flex min-h-11 w-full items-center gap-3 rounded-sm px-3 text-start font-medium hover:bg-sidebar-active aria-[current=page]:bg-sidebar-active aria-[current=page]:text-accent'

function Item({ item, compact, destinations, onLogout, onExpand, preview }) {
  const { t } = useTranslation('navigation')
  const [expanded, setExpanded] = useState(false)
  const { id, icon: Icon, children } = item
  const label = t(id)
  const links = children?.filter(key => destinations[key] || preview)
  const content = <><Icon size={20} />{!compact && <span>{label}</span>}</>
  const props = { className: base, 'aria-label': compact ? label : undefined }

  // A missing destination never falls back to a clickable placeholder.
  let control
  if (links?.length) {
    control = <button type="button" {...props} aria-expanded={!compact && expanded} onClick={() => {
      if (compact) onExpand()
      setExpanded(compact || !expanded)
    }}>{content}{!compact && <ChevronDown size={16} className={expanded ? 'rotate-180' : ''} />}</button>
  } else if (id === 'logout' && onLogout) {
    control = <button type="button" {...props} onClick={onLogout}>{content}</button>
  } else if (destinations[id]) {
    control = <NavLink {...props} to={destinations[id]}>{content}</NavLink>
  } else if (preview) {
    control = <span {...props} role="link" aria-disabled="true" tabIndex={0}
      aria-current={id === 'dashboard' ? 'page' : undefined}>{content}</span>
  } else return null

  if (compact) return <Tooltip className="block" label={label}>{control}</Tooltip>
  return <>
    {control}
    {expanded && links?.map(key => destinations[key] ?
      <NavLink className={base} key={key} to={destinations[key]}>{t(key)}</NavLink> :
      <span className={base} key={key}>{t(key)}</span>)}
  </>
}

export default function Sidebar({ navigation, compact, mobile, destinations = {}, ...props }) {
  const { t } = useTranslation('navigation')
  return <nav aria-label={t('dashboard')} className={compact ? 'px-3 py-4' : 'p-4'}>
    {!mobile && <Logo compact={compact} className={compact ? 'ms-1' : 'ms-3'} />}
    {navigation.map(group => {
      const visible = group.items.filter(item => props.preview || destinations[item.id] ||
        item.children?.some(key => destinations[key]) || (item.id === 'logout' && props.onLogout))
      if (!visible.length) return null
      return <div className="mt-5" key={group.title}>
        {!compact && <p className="mb-1 px-3 text-xs font-semibold text-sidebar-muted uppercase ltr:tracking-widest">
          {t(group.title)}
        </p>}
        {visible.map(item => <Item key={item.id} item={item} compact={compact} destinations={destinations} {...props} />)}
      </div>
    })}
  </nav>
}
