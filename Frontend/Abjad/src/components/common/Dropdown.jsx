import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import Button from './Button'

export default function Dropdown({ trigger, items, disabled, className = '' }) {
  const [open, setOpen] = useState(false)
  const root = useRef(null)
  const button = useRef(null)
  const id = useId()
  useEffect(() => {
    if (!open) return
    function dismiss(event) {
      if (!root.current.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [open])

  useEffect(() => {
    if (!open) return
    const menu = root.current.querySelector('ul')
    function align() {
      menu.style.translate = '0'
      const box = menu.getBoundingClientRect()
      const shift = Math.max(8 - box.left, Math.min(0, document.documentElement.clientWidth - box.right - 8))
      menu.style.translate = shift + 'px'
    }
    align()
    window.addEventListener('resize', align)
    return () => window.removeEventListener('resize', align)
  }, [open])

  function close() {
    setOpen(false)
    button.current.focus()
  }
  function navigate(event) {
    if (event.key === 'Escape') return close()
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return
    event.preventDefault()
    setOpen(true)
    requestAnimationFrame(() => {
      const options = [...(root.current?.querySelectorAll('li button:enabled') || [])]
      const index = options.indexOf(document.activeElement)
      const next = event.key === 'ArrowDown' ? index + 1 : (index < 0 ? -1 : index - 1)
      options.at(next % options.length)?.focus()
    })
  }
  return <div ref={root} className={`relative inline-block ${className}`} onKeyDown={navigate}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
    <Button ref={button} disabled={disabled} variant="ghost" aria-expanded={open} aria-controls={id}
      endIcon={<ChevronDown size={16} />} onClick={() => setOpen(!open)}>{trigger}</Button>
    <ul id={id} hidden={!open} className="fade absolute end-0 z-(--layer-panel) w-48 max-w-[85vw] rounded-md border border-border bg-surface-elevated p-2 shadow-floating">
      {items.map(item => <li key={item.label}>
        <Button variant="ghost" fullWidth disabled={item.disabled} onClick={() => {
          close()
          item.onSelect()
        }}>{item.label}</Button>
      </li>)}
    </ul>
  </div>
}
