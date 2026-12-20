import { useTranslation } from 'react-i18next'
import Button from '../common/Button'
import Skeleton from '../feedback/Skeleton'
import ErrorMessage from '../feedback/ErrorMessage'
import EmptyState from '../feedback/EmptyState'

function displayCell(column, row) {
  const content = column.render ? column.render(row[column.key], row) : row[column.key]
  return ['numeric', 'date', 'reference'].includes(column.type) ? <bdi>{content}</bdi> : content
}

export default function DataTable({
  columns, rows = [], rowKey = 'id', actions, loading, error, empty, label, onRetry,
  mobileCards = false, selection, sort, className = '', ...props
}) {
  const { t } = useTranslation()
  const idOf = row => typeof rowKey === 'function' ? rowKey(row) : row[rowKey]
  if (!rows.length && loading) return <Skeleton lines={6} className="min-h-56" />
  const tableName = label || t('tableData')
  const allSelected = selection && rows.every(row => selection.ids.includes(idOf(row)))
  const selected = selection ? rows.filter(row => selection.ids.includes(idOf(row))) : []
  const primary = columns.find(column => column.rowHeader) ?? columns[0]

  function checkbox(row) {
    return <label className="table-select">
      <input type="checkbox" disabled={loading || !!error} checked={selection.ids.includes(idOf(row))}
        onChange={() => selection.toggle(idOf(row))} aria-label={t('ux.selectRecord', { name: row[primary.key] })} />
    </label>
  }

  return <div className="space-y-3">
    {error && <div className="flex flex-wrap items-center gap-2"><ErrorMessage>{typeof error === 'string' && error}</ErrorMessage>
      {onRetry && <Button variant="outline" onClick={onRetry}>{t('ux.retry')}</Button>}</div>}
    {loading && <p role="status" className="text-sm text-muted">{t('ux.updating')}</p>}
    {!rows.length && !error && (empty ?? <EmptyState />)}
    {!!rows.length && <>
      {selection && <div className="flex flex-wrap items-center gap-2">
        <label className="table-select gap-2"><input type="checkbox" checked={allSelected} disabled={loading || !!error}
          onChange={() => selection.togglePage(rows.map(idOf), allSelected)} />{t('ux.selectPage')}</label>
        <span role="status">{t('ux.selected', { count: selected.length })}</span>
        {!!selected.length && <Button variant="outline" disabled={loading || !!error}
          onClick={() => selection.download(selected)}>{t('ux.downloadSelected')}</Button>}
      </div>}
      <div className={mobileCards ? 'table-desktop' : undefined}>
        <div className={`ui-table-wrap max-w-full overflow-x-auto rounded-sm ${className}`}
          role="region" tabIndex={0} aria-label={tableName} aria-busy={loading || undefined}>
          <table className="w-full text-start text-sm" {...props}>
            <caption className="sr-only">{tableName}</caption>
            <thead className="bg-background text-muted">
              <tr>
                {selection && <th scope="col" className="p-3"><span className="sr-only">{t('ux.selection')}</span></th>}
                {columns.map(column => <th key={column.key} scope="col" className={`p-3 font-medium ${column.type === 'numeric' ? 'text-end' : 'text-start'}`}
                  aria-sort={sort?.key === column.key ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined}>
                  {sort && column.sortable ? <button type="button" className="min-h-11 underline" onClick={() => sort.onChange(column.key)}>{column.label}</button> : column.label}
                </th>)}
                {actions && <th scope="col" className="p-3 text-start">{t('actions')}</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map(row => <tr key={idOf(row)}>
                {selection && <td>{checkbox(row)}</td>}
                {columns.map(column => {
                  const Cell = column.rowHeader ? 'th' : 'td'
                  return <Cell key={column.key} scope={column.rowHeader ? 'row' : undefined}
                    className={`min-w-28 p-3 ${column.type === 'numeric' ? 'text-end tabular-nums' : 'text-start'}`}>
                    {displayCell(column, row)}
                  </Cell>
                })}
                {actions && <td className="p-3">{actions(row)}</td>}
              </tr>)}
            </tbody>
          </table>
        </div>
      </div>
      {mobileCards && <ul className="table-mobile" aria-label={tableName} aria-busy={loading || undefined}>
        {rows.map(row => <li key={idOf(row)} className="table-card">
          <div className="flex items-center justify-between gap-2"><strong dir="auto">{displayCell(primary, row)}</strong>
            {selection && checkbox(row)}</div>
          {columns.some(column => column.mobile) && <dl>{columns.filter(column => column.mobile && column !== primary).map(column =>
            <div key={column.key}><dt>{column.label}</dt><dd>{displayCell(column, row)}</dd></div>)}</dl>}
          <details><summary className="min-h-11 py-3">{t('ux.recordDetails')}</summary>
            <dl>{columns.filter(column => !column.mobile && column !== primary).map(column =>
              <div key={column.key}><dt>{column.label}</dt><dd>{displayCell(column, row)}</dd></div>)}</dl>
          </details>
          {actions?.(row)}
        </li>)}
      </ul>}
    </>}
  </div>
}
