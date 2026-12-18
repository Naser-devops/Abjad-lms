import { useTranslation } from 'react-i18next'
import DataTable from '../../../../components/tables/DataTable'
import Badge from '../../../../components/common/Badge'
import Dropdown from '../../../../components/common/Dropdown'
import ContentImage from '../../ContentImage'
import getImageUrl from '../../../../utils/getImageUrl'

export default function CategoriesTable({ items, onEdit, onAction, busy }) {
  const { t } = useTranslation('categories')
  return <div className="space-y-2">
    <p className="text-sm text-muted lg:hidden">{t('scrollHint')}</p>
    <DataTable label={t('title')} rows={items} columns={[
    { key: 'image', label: t('imageColumn'), render: image => <ContentImage src={getImageUrl(image)} className="size-14" /> },
    { key: 'name', label: t('name'), render: name => <strong dir="auto">{name}</strong> },
    { key: 'description', label: t('description'), render: value => <span className="block min-w-32 max-w-64 whitespace-pre-wrap" dir="auto">{value || '—'}</span> },
    { key: 'courses_count', label: t('courseCount'), render: value => value ?? '—' },
    { key: 'status', label: t('common:status'), render: status => <Badge tone={status === 'active' ? 'success' : 'neutral'}>{t(status)}</Badge> },
  ]} actions={category => <Dropdown trigger={t('common:actions')} disabled={busy}
    className="[&>ul]:static" items={[
      { label: t('common:edit'), onSelect: () => onEdit(category) },
      { label: t(category.status === 'active' ? 'deactivate' : 'activate'), onSelect: () => onAction(category, 'toggle') },
      { label: t('common:remove'), onSelect: () => onAction(category, 'delete') },
    ]} />} />
  </div>
}
