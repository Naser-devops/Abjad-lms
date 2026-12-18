import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Button from './Button'

const widths = { sm: 'w-sm', md: 'w-lg', lg: 'w-3xl', sidebar: 'w-(--sidebar)' }

export default function Modal({ open, onClose, title, size = 'md', drawer, className = '', children, ...props }) {
  const ref = useRef(null)
  const label = useId()
  const { t } = useTranslation()

  useEffect(() => {
    if (!open) return
    const dialog = ref.current
    const trigger = document.activeElement
    // Native modal dialogs isolate the page and keep keyboard focus inside.
    dialog.showModal()
    return () => {
      dialog.close()
      trigger?.focus({ preventScroll: true })
    }
  }, [open])

  return <dialog ref={ref} aria-labelledby={label} onCancel={event => {
    event.preventDefault()
    onClose()
  }} onClick={event => {
    if (event.target === ref.current) onClose()
  }} className={`panel ${drawer ? 'drawer' : 'rounded-lg'} ${widths[size]} ${className}`} {...props}>
    <div className={drawer ? 'min-h-full p-4' : 'p-6'}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 id={label} className="text-xl">{title}</h2>
        <Button variant="ghost" size="icon" aria-label={t('close')} startIcon={<X />} onClick={onClose} />
      </div>
      {open && children}
    </div>
  </dialog>
}
