import { useTranslation } from 'react-i18next'
import Loader from '../feedback/Loader'
import ErrorMessage from '../feedback/ErrorMessage'
import EmptyState from '../feedback/EmptyState'

export default function DataTable({
  columns, rows = [], rowKey = 'id', actions, loading, error, empty, label, className = '', ...props
}) {
  const { t } = useTranslation()
  if (loading) return <Loader />
  if (error) return <ErrorMessage>{typeof error === 'string' && error}</ErrorMessage>
  if (!rows.length) return empty ?? <EmptyState />

  // Contain wide tables and let keyboard users scroll the region.
  return <div className={`ui-table-wrap max-w-full overflow-x-auto rounded-sm ${className}`}
    role="region" tabIndex={0} aria-label={label}>
    <table className="w-full text-start text-sm" aria-label={label} {...props}>
      <thead className="bg-background text-muted">
        <tr>{columns.map(column => <th key={column.key} scope="col" className="p-3 text-start font-medium">
          {column.label}
        </th>)}
        {actions && <th scope="col" className="p-3 text-start">{t('actions')}</th>}</tr>
      </thead>
      <tbody className="divide-y divide-border">
        {rows.map(row => <tr key={typeof rowKey === 'function' ? rowKey(row) : row[rowKey]}>
          {columns.map(column => <td key={column.key} className="min-w-28 p-3">
            {column.render ? column.render(row[column.key], row) : row[column.key]}
          </td>)}
          {actions && <td className="p-3">{actions(row)}</td>}
        </tr>)}
      </tbody>
    </table>
  </div>
}
