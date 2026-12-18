import { useTranslation } from 'react-i18next'
import SearchInput from '../../../../components/forms/SearchInput'
import Select from '../../../../components/forms/Select'

export default function CourseFilters({ filters, onChange, options }) {
  const { t } = useTranslation('courses')
  const all = { value: '', label: t('management:all') }
  const select = (key, label, choices) => <Select label={label} value={filters[key]}
    onChange={e => onChange(key, e.target.value)} options={choices} />
  return <div className="grid gap-4 min-[390px]:grid-cols-2 xl:grid-cols-3">
    <div className="min-[390px]:col-span-2 xl:col-span-1">
      <SearchInput label={t('search')} value={filters.search} maxLength={200} onChange={e => onChange('search', e.target.value)} />
    </div>
    {select('category_id', t('category'), [all, ...(options?.categories ?? []).map(c => ({ value: String(c.id), label: c.name }))])}
    {select('level_id', t('level'), [all, ...(options?.levels ?? []).map(l => ({ value: String(l.id), label: l.name }))])}
    {select('status', t('common:status'), [all, ...['draft', 'published', 'archived'].map(value => ({ value, label: t('common:' + value) }))])}
    {select('sort_by', t('management:sort'), [
      { value: 'created_at', label: t('management:created') }, { value: 'title', label: t('courseTitle') },
      { value: 'published_at', label: t('publishedAt') }, { value: 'id', label: 'ID' },
    ])}
    {select('sort_dir', t('management:order'), ['asc', 'desc'].map(value => ({ value, label: t('management:' + value) })))}
  </div>
}
