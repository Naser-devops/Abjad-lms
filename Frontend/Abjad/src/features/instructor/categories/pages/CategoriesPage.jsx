import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { Plus } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../../../components/common/PageHeader'
import Button from '../../../../components/common/Button'
import Card from '../../../../components/common/Card'
import Modal from '../../../../components/common/Modal'
import ConfirmDialog from '../../../../components/feedback/ConfirmDialog'
import Skeleton from '../../../../components/feedback/Skeleton'
import Pagination from '../../../../components/tables/Pagination'
import CategoryFilters from '../components/CategoryFilters'
import CategoriesTable from '../components/CategoriesTable'
import CategoryForm from '../components/CategoryForm'
import ContentError from '../../ContentError'
import { fetchCategories, fetchCategory, mutateCategory } from '../categorySlice'
import { errorText } from '../../contentApi'
import { clearInstructor } from '../../../auth/instructor/instructorAuthSlice'

export default function CategoriesPage() {
  const { t } = useTranslation('categories')
  const dispatch = useDispatch()
  const { items, status, error, pagination, selected, detailStatus, detailError, mutationStatus } = useSelector(state => state.categories)
  const [filters, setFilters] = useState({ search: '', status: '', sort_by: 'name', sort_dir: 'asc', page: 1, per_page: 10 })
  const [refresh, setRefresh] = useState(0)
  const [editor, setEditor] = useState(null)
  const [confirmation, setConfirmation] = useState(null)
  const busy = mutationStatus === 'loading'

  useEffect(() => {
    let request
    const timer = setTimeout(() => { request = dispatch(fetchCategories(filters)) }, 250)
    return () => { clearTimeout(timer); request?.abort() }
  }, [dispatch, filters, refresh])

  useEffect(() => {
    if (!editor?.id) return
    const request = dispatch(fetchCategory(editor.id))
    return () => request.abort()
  }, [dispatch, editor])

  function change(key, value) {
    setFilters(previous => ({ ...previous, [key]: value, page: key === 'page' ? value : 1 }))
  }

  function refreshList(deleted = false) {
    if (deleted && items.length === 1 && filters.page > 1) change('page', filters.page - 1)
    else setRefresh(value => value + 1)
  }

  async function execute(args, success) {
    try {
      await dispatch(mutateCategory(args)).unwrap()
      toast.success(t(success))
      refreshList(args.operation === 'delete')
    } catch (failure) {
      if (failure.status === 401) dispatch(clearInstructor())
      if (!failure.cancelled && failure.name !== 'ConditionError') toast.error(errorText(t, failure, 'categoryConflict'))
      throw failure
    }
  }

  async function save(data) {
    await execute({ id: editor.id, data }, editor.id ? 'updated' : 'created')
    setEditor(null)
  }

  async function confirm() {
    const { category, operation } = confirmation
    try {
      await execute({ id: category.id, operation, data: operation === 'toggle' ?
        { status: category.status === 'active' ? 'inactive' : 'active' } : undefined },
      operation === 'delete' ? 'deleted' : 'statusUpdated')
      setConfirmation(null)
    } catch {
      // Keep the dialog available so the instructor can dismiss or retry.
    }
  }

  const editing = editor?.id
  const detailReady = selected?.id === editing && detailStatus === 'succeeded'
  const loading = status === 'loading' || status === 'idle'

  return <div className="space-y-6">
    <PageHeader title={t('title')} description={t('subtitle')} actions={
      <Button startIcon={<Plus size={18} />} onClick={() => setEditor({})}>{t('add')}</Button>
    } />
    <Card><CategoryFilters filters={filters} onChange={change} /></Card>
    <Card>
      {loading ? <Skeleton lines={6} /> : error ? <ContentError error={error} onRetry={() => refreshList()} /> :
        <CategoriesTable items={items} busy={busy} onEdit={category => setEditor({ id: category.id })}
          onAction={(category, operation) => setConfirmation({ category, operation })} />}
      {pagination && <Pagination className="mt-4" meta={pagination} disabled={loading || !!error}
        onPageChange={page => change('page', page)} />}
    </Card>
    <Modal open={!!editor} onClose={() => !busy && setEditor(null)} title={t(editing ? 'edit' : 'add')}>
      {editor && (editing && !detailReady ? (detailError ?
        <ContentError error={detailError} onRetry={() => setEditor({ id: editing })} /> : <Skeleton lines={4} />) :
        <CategoryForm key={editor.id ?? 'new'} category={editing ? selected : null} onSave={save}
          busy={busy} onCancel={() => setEditor(null)} />)}
    </Modal>
    <ConfirmDialog open={!!confirmation} title={t('management:confirmAction')} busy={busy}
      onClose={() => !busy && setConfirmation(null)} onConfirm={confirm}>
      {confirmation && <p>{t(confirmation.operation === 'delete' ? 'confirmDelete' :
        confirmation.category.status === 'active' ? 'confirmDeactivate' : 'confirmActivate', { name: confirmation.category.name })}</p>}
    </ConfirmDialog>
  </div>
}
