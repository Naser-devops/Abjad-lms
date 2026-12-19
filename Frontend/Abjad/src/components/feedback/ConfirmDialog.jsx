import { useTranslation } from 'react-i18next'
import Modal from '../common/Modal'
import Button from '../common/Button'

export default function ConfirmDialog({ onConfirm, onClose, busy, children, confirmLabel, confirmVariant = 'danger', ...props }) {
  const { t } = useTranslation()
  return <Modal size="sm" onClose={onClose} {...props}>
    {children}
    <div className="mt-6 flex flex-wrap justify-end gap-3">
      <Button variant="outline" onClick={onClose}>{t('cancel')}</Button>
      <Button variant={confirmVariant} loading={busy} onClick={onConfirm}>{confirmLabel || t('confirm')}</Button>
    </div>
  </Modal>
}
