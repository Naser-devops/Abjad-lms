import { useId, useState } from 'react'
import { createPortal } from 'react-dom'

export default function Tooltip({ label, children, className = '' }) {
  const [position, setPosition] = useState(null)
  const id = useId()
  function show(event) {
    // Portal escapes the sidebar's scroll container.
    const box = event.currentTarget.getBoundingClientRect()
    const rtl = document.dir === 'rtl'
    const space = rtl ? box.left : innerWidth - box.right
    const top = Math.max(4, Math.min(innerHeight - 60, box.top))
    if (space > 160) setPosition({ top, insetInlineStart: innerWidth - space + 6 })
    else setPosition({ top: Math.max(0, top - 44), left: Math.max(4, Math.min(innerWidth - 240, box.left)) })
  }
  return <span className={className} onMouseEnter={show} onFocus={show} onMouseLeave={() => setPosition(null)}
    onBlur={() => setPosition(null)} onKeyDown={e => { if (e.key === 'Escape') setPosition(null) }}>
    {children}
    {position && createPortal(<span role="tooltip" id={id} style={position}
      className="fixed z-(--layer-panel) max-w-56 rounded-sm border border-border bg-surface-elevated px-3 py-2 text-heading shadow-floating">
      {label}
    </span>, document.body)}
  </span>
}
