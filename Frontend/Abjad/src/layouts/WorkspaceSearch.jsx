import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import api from '../api/axios'
import Modal from '../components/common/Modal'
import Button from '../components/common/Button'
import SearchInput from '../components/forms/SearchInput'

const sources = {
  admin: [
    { key: 'students', endpoint: '/admin/students', find: '/admin/students', title: row => row.name },
    { key: 'courses', endpoint: '/admin/courses', find: '/admin/courses', title: row => row.title },
    { key: 'payments', endpoint: '/admin/payments', find: '/admin/payments', title: row => '#' + row.id, numberOnly: true },
  ],
  instructor: [
    { key: 'students', endpoint: '/api/instructor/students', find: '/instructor/students', title: row => row.name, direct: true },
    { key: 'courses', endpoint: '/api/instructor/courses', find: '/instructor/courses', title: row => row.title, direct: true },
  ],
}

export default function WorkspaceSearch({ role }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [result, setResult] = useState(null)
  const [retry, setRetry] = useState(0)
  const term = query.trim()
  const groups = sources[role]
  const current = result?.term === term && result.retry === retry ? result : null

  useEffect(() => {
    if (!open || term.length < 2) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      const matches = await Promise.all(groups.filter(group => !group.numberOnly || /^\d+$/.test(term)).map(async group => {
        try {
          const response = await api.get(group.endpoint, { params: { search: term, per_page: 5 }, signal: controller.signal })
          return { ...group, rows: response.data.data.data }
        } catch {
          return { ...group, failed: true, rows: [] }
        }
      }))
      if (!controller.signal.aborted) setResult({ term, matches, retry })
    }, 250)
    return () => { clearTimeout(timer); controller.abort() }
  }, [groups, open, retry, term])

  function close() {
    setOpen(false)
    setQuery('')
    setResult(null)
  }

  return <>
    <Button variant="ghost" size="icon" aria-label={t('ux.searchWorkspace')}
      startIcon={<Search size={18} />} onClick={() => setOpen(true)} />
    <Modal open={open} title={t('ux.searchWorkspace')} onClose={close}>
      <SearchInput data-initial-focus="" label={t('ux.searchWorkspace')} value={query} maxLength={100}
        onChange={event => setQuery(event.target.value)} />
      <p className="mt-2 text-sm text-muted" role="status">
        {t(term.length < 2 ? 'ux.searchHint' : current ? 'ux.searchComplete' : 'ux.searching')}
      </p>
      {current?.matches.map(group => <section key={group.key} className="mt-3">
        <h3 className="text-base font-semibold">{t('ux.search_' + group.key)}</h3>
        {group.failed ? <Button variant="outline" onClick={() => setRetry(value => value + 1)}>{t('ux.retry')}</Button> :
          group.rows.length ? <ul>{group.rows.map(row => <li key={row.id}>
            <Link className="inline-flex min-h-11 items-center text-primary underline" onClick={close}
              to={group.direct ? group.find + '/' + row.id : group.find + '?' + new URLSearchParams({ search: group.numberOnly ? String(row.id) : group.title(row) })}>
              <bdi>{group.title(row)}</bdi>
            </Link></li>)}</ul> : <p className="text-sm text-muted">{t('ux.noMatches')}</p>}
      </section>)}
    </Modal>
  </>
}
