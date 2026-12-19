import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { Bell } from 'lucide-react'
import PageHeader from '../../../components/common/PageHeader'
import Button from '../../../components/common/Button'
import Card from '../../../components/common/Card'
import Badge from '../../../components/common/Badge'
import EmptyState from '../../../components/feedback/EmptyState'
import Pagination from '../../../components/tables/Pagination'
import useInstructorResource from './useInstructorResource'
import ManagementState from './ManagementState'
import { fetchResource } from './managementSlice'
import formatDate from '../../../utils/formatDate'

const unreadUrl = '/api/instructor/notifications/unread-count'

export default function NotificationsPage() {
  const { t, i18n } = useTranslation('instructorManagement')
  const dispatch = useDispatch()
  const [page, setPage] = useState(1)
  const url = '/api/instructor/notifications'
  const resource = useInstructorResource('notifications', url, { page })
  async function mark(path) {
    try {
      await resource.mutate('patch', path)
      dispatch(fetchResource({ key: 'unread', url: unreadUrl, scope: JSON.stringify({ url: unreadUrl, params: {}, mode: '' }) }))
    } catch { /* Mutation feedback is displayed by the resource. */ }
  }
  return <div className="space-y-6">
    <PageHeader title={t('notifications')} actions={<Button disabled={resource.busy || !resource.data} onClick={() => mark(url + '/read-all')}>{t('readAll')}</Button>} />
    <ManagementState resource={resource}>
      {resource.data && <Card className="space-y-4">
        {!resource.data.data.length && <EmptyState icon={<Bell />} />}
        {resource.data.data.map(item => <div key={item.id} className="flex flex-wrap justify-between items-start gap-3 border-b border-border pb-4">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap gap-2"><Badge tone={item.read_at ? 'neutral' : 'info'}>{t(item.read_at ? 'read' : 'unread')}</Badge>
              <span className="text-sm text-muted">{formatDate(item.created_at, { dateStyle: 'medium', timeStyle: 'short' }, i18n.language)}</span></div>
            {typeof item.data?.title === 'string' && <h3 className="text-lg" dir="auto">{item.data.title}</h3>}
            <p dir="auto" className="whitespace-pre-wrap">{typeof item.data?.message === 'string' ? item.data.message : t('notification')}</p>
          </div>
          {!item.read_at && <Button variant="outline" disabled={resource.busy} onClick={() => mark(url + '/' + item.id + '/read')}>{t('markRead')}</Button>}
        </div>)}
        <Pagination meta={resource.data} onPageChange={setPage} />
      </Card>}
    </ManagementState>
  </div>
}
