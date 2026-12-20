import { Search } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Button from '../../../components/common/Button'
import SearchInput from '../../../components/forms/SearchInput'
import Select from '../../../components/forms/Select'

export default function CourseFilters({ filters, categories, levels, onSearch, onClear }) {
  const { t } = useTranslation('public')
  const appliedKey = JSON.stringify(filters)
  const [draft, setDraft] = useState({ appliedKey, values: filters })
  if (draft.appliedKey !== appliedKey) setDraft({ appliedKey, values: filters })

  function update(event) {
    const { name, value } = event.target
    setDraft(current => ({ ...current, values: { ...current.values, [name]: value } }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    onSearch({
      search: form.get('search').trim(),
      category_id: form.get('category_id'),
      level_id: form.get('level_id'),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto] lg:items-end">
      <SearchInput
        name="search"
        label={t('catalog.search')}
        placeholder={t('catalog.placeholder')}
        value={draft.values.search}
        onChange={update}
        maxLength={200}
      />
      <Select name="category_id" label={t('catalog.category')} value={draft.values.category_id} onChange={update}>
        <option value="">{t('catalog.allCategories')}</option>
        {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
      </Select>
      <Select name="level_id" label={t('catalog.level')} value={draft.values.level_id} onChange={update}>
        <option value="">{t('catalog.allLevels')}</option>
        {levels.map(level => <option key={level.id} value={level.id}>{level.name}</option>)}
      </Select>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" startIcon={<Search size={17} aria-hidden="true" />}>
          {t('catalog.apply')}
        </Button>
        <Button variant="outline" onClick={() => {
          setDraft({ appliedKey, values: { search: '', category_id: '', level_id: '' } })
          onClear()
        }}>{t('catalog.clear')}</Button>
      </div>
    </form>
  )
}
