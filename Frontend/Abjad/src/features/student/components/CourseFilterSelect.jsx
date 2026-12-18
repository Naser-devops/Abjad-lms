import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import api from '../../../api/axios'
import Select from '../../../components/forms/Select'
import Button from '../../../components/common/Button'
import ErrorMessage from '../../../components/feedback/ErrorMessage'

export default function CourseFilterSelect({
  url, label, allLabel, namesKey, value, onChange,
}) {
  const { t } = useTranslation()
  const [options, setOptions] = useState(null)
  const [hasError, setHasError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true

    async function loadOptions() {
      try {
        let items = []
        let page = 1
        let lastPage = 1

        // Laravel returns a page of options at a time.
        while (active && page <= lastPage) {
          const response = await api.get(url, {
            params: { page: page, per_page: 100 },
          })

          const result = response.data.data
          items = items.concat(result.data)
          lastPage = result.last_page
          page = page + 1
        }

        if (active) {
          setOptions(items)
        }
      } catch {
        if (active) {
          setHasError(true)
        }
      }
    }

    loadOptions()

    return () => {
      active = false
    }
  }, [url, attempt])

  function retry() {
    setHasError(false)
    setAttempt(attempt + 1)
  }

  if (hasError) {
    return (
      <div className="grid gap-1">
        <ErrorMessage>{t('filterLoadError', { label: label })}</ErrorMessage>
        <Button variant="outline" onClick={retry}>{t('retry')}</Button>
      </div>
    )
  }

  return (
    <Select label={label} value={value} onChange={onChange} disabled={!options}>
      <option value="">{options ? allLabel : t('loading')}</option>

      {options && options.map(function (item) {
        return (
          <option key={item.id} value={item.id}>
            {t(namesKey + '.' + item.name, item.name)}
          </option>
        )
      })}
    </Select>
  )
}
