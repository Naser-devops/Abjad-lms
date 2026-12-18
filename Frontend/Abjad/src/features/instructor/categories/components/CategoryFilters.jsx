import { useTranslation } from 'react-i18next'
import SearchInput from '../../../../components/forms/SearchInput'
import Select from '../../../../components/forms/Select'

export default function CategoryFilters({ filters, onChange }) {
  const { t } = useTranslation('categories')
  return <div className="grid gap-4 min-[390px]:grid-cols-2 xl:grid-cols-4">
    <div className="min-[390px]:col-span-2 xl:col-span-1">
      <SearchInput label={t('search')} maxLength={200} value={filters.search} onChange={e => onChange('search', e.target.value)} />
    </div>
    <Select label={t('common:status')} value={filters.status} onChange={e => onChange('status', e.target.value)}
      options={[{ value: '', label: t('management:all') }, ...['active', 'inactive'].map(value => ({ value, label: t(value) }))]} />
    <Select label={t('management:sort')} value={filters.sort_by} onChange={e => onChange('sort_by', e.target.value)}
      options={[{ value: 'name', label: t('name') }, { value: 'created_at', label: t('management:created') }, { value: 'id', label: 'ID' }]} />
    <Select label={t('management:order')} value={filters.sort_dir} onChange={e => onChange('sort_dir', e.target.value)}
      options={['asc', 'desc'].map(value => ({ value, label: t('management:' + value) }))} />
  </div>
}
