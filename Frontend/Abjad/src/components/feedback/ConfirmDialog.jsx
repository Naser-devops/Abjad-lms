import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Modal from '../common/Modal'
import Button from '../common/Button'
import Input from '../forms/Input'

export default function ConfirmDialog({ open, onConfirm, onClose, busy, children, verifyText, confirmLabel, confirmVariant = 'danger', ...props }) {
  const { t } = useTranslation()
  return <Modal open={open} size="sm" onClose={() => !busy && onClose?.()} {...props}>
    {children}
    {open && <ConfirmationControls key={verifyText} verifyText={verifyText} busy={busy} onClose={onClose}
      onConfirm={onConfirm} label={confirmLabel || t('confirm')} variant={confirmVariant} />}
  </Modal>
}

function ConfirmationControls({ verifyText, busy, onClose, onConfirm, label, variant }) {
  const { t } = useTranslation()
  const [confirmation, setConfirmation] = useState('')
  return <>
    {verifyText && <div className="mt-4"><Input value={confirmation} autoComplete="off" dir="auto"
      label={t('ux.verifyAction', { value: verifyText })} onChange={event => setConfirmation(event.target.value)} /></div>}
    <div className="mt-6 flex flex-wrap justify-end gap-3">
      <Button variant="outline" data-initial-focus="" disabled={busy} onClick={onClose}>{t('cancel')}</Button>
      <Button variant={variant} loading={busy} disabled={!!verifyText && confirmation.trim() !== String(verifyText)}
        onClick={onConfirm}>{label}</Button>
    </div>
  </>
}
