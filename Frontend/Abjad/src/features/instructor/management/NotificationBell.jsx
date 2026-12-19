import { Bell } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Button from '../../../components/common/Button'
import useInstructorResource from './useInstructorResource'

export default function NotificationBell() {
  const { t } = useTranslation('instructorManagement')
  const navigate = useNavigate()
  const resource = useInstructorResource('unread', '/api/instructor/notifications/unread-count')
  const count = resource.data?.count
  return <Button variant="ghost" size="icon" aria-label={t('notifications') + (count == null ? '' : ' (' + count + ')')}
    title={t('notifications')} onClick={() => navigate('/instructor/notifications')} className="relative" startIcon={<Bell size={20} />}>
    {count > 0 && <span className="absolute top-0 end-0 bg-danger text-on-danger px-1 rounded-full text-xs tabular-nums">{count > 99 ? '99+' : count}</span>}
  </Button>
}
