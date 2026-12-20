import { useId } from 'react'

export default function Tabs({ items, value, onChange, label, className = '' }) {
  const id = useId()
  const focusable = items.find(item => item.value === value && !item.disabled) ?? items.find(item => !item.disabled)
  function navigate(event) {
    const tabs = [...event.currentTarget.querySelectorAll('button:enabled')]
    const index = tabs.indexOf(event.target)
    if (index < 0) return
    const step = document.dir === 'rtl' ? -1 : 1
    const next = { ArrowRight: index + step, ArrowLeft: index - step, Home: 0, End: -1 }[event.key]
    if (next === undefined) return
    event.preventDefault()
    const tab = tabs.at(next % tabs.length)
    tab.focus()
    tab.click()
  }
  return <div className={className}>
    <div role="tablist" aria-label={label} onKeyDown={navigate} className="flex flex-wrap gap-2 border-b border-border">
      {items.map(item => <button type="button" key={item.value} role="tab" id={id + item.value}
        aria-controls={id + '-panel-' + item.value} aria-selected={item.value === value}
        tabIndex={item === focusable ? 0 : -1} disabled={item.disabled}
        className="min-h-11 px-3 aria-selected:border-b-2 aria-selected:text-primary disabled:text-muted"
        onClick={() => onChange(item.value)}>{item.label}</button>)}
    </div>
    {items.map(item => <div key={item.value} id={id + '-panel-' + item.value} role="tabpanel"
      aria-labelledby={id + item.value} hidden={value !== item.value} className="fade pt-4" tabIndex={0}>
      {item.content}
    </div>)}
  </div>
}
