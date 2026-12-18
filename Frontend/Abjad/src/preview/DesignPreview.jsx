import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Route, Routes, useNavigate } from 'react-router-dom'
import { BookOpen, Layers, Plus, SwatchBook, Type } from 'lucide-react'
import toast from 'react-hot-toast'
import InstructorLayout from '../layouts/InstructorLayout'
import AdminLayout from '../layouts/AdminLayout'
import StudentLayout from '../layouts/StudentLayout'
import PublicLayout from '../layouts/PublicLayout'
import AuthLayout from '../layouts/AuthLayout'
import Button from '../components/common/Button'
import ThemeToggle from '../components/common/ThemeToggle'
import LanguageSwitcher from '../components/common/LanguageSwitcher'
import Logo from '../components/common/Logo'
import Card from '../components/common/Card'
import StatCard from '../components/common/StatCard'
import PageHeader from '../components/common/PageHeader'
import Badge from '../components/common/Badge'
import Avatar from '../components/common/Avatar'
import ProgressBar from '../components/common/ProgressBar'
import Breadcrumb from '../components/common/Breadcrumb'
import Modal from '../components/common/Modal'
import Drawer from '../components/common/Drawer'
import Dropdown from '../components/common/Dropdown'
import Tooltip from '../components/common/Tooltip'
import Tabs from '../components/common/Tabs'
import Input from '../components/forms/Input'
import Select from '../components/forms/Select'
import SearchInput from '../components/forms/SearchInput'
import Textarea from '../components/forms/Textarea'
import Radio from '../components/forms/Radio'
import Checkbox from '../components/forms/Checkbox'
import FileUpload from '../components/forms/FileUpload'
import Loader from '../components/feedback/Loader'
import Skeleton from '../components/feedback/Skeleton'
import EmptyState from '../components/feedback/EmptyState'
import ErrorMessage from '../components/feedback/ErrorMessage'
import ConfirmDialog from '../components/feedback/ConfirmDialog'
import DataTable from '../components/tables/DataTable'
import Pagination from '../components/tables/Pagination'

const layouts = {
  instructor: InstructorLayout, admin: AdminLayout, student: StudentLayout,
  public: PublicLayout, auth: AuthLayout,
}

function Fields() {
  const { t } = useTranslation()
  return <div className="grid min-w-0 gap-4">
    <Input label={t('sample')} hint={t('example')} required />
    <Input label={t('password')} type="password" autoComplete="off" error={t('validation:required')} />
    <SearchInput disabled />
    <Checkbox label={t('choice')} />
    <Radio name="choice" label={t('choice')} />
    <FileUpload label={t('file')} />
    <Textarea label={t('notes')} />
  </div>
}

function Actions() {
  const { t } = useTranslation()
  const [panel, setPanel] = useState('')
  const close = () => setPanel('')
  return <Card title={t('controls')}>
    <div className="flex flex-wrap gap-3">
      <Tooltip label={t('dialog')}>
        <Button startIcon={<Plus size={18} />} onClick={() => setPanel('modal')}>{t('dialog')}</Button>
      </Tooltip>
      <Button variant="secondary" onClick={() => setPanel('drawer')}>{t('drawer')}</Button>
      <Button variant="outline" onClick={() => toast.success(t('success'))}>{t('success')}</Button>
      <Button variant="ghost" onClick={() => toast.error(t('error'))}>{t('error')}</Button>
      <Button variant="danger" onClick={() => setPanel('confirm')}>{t('remove')}</Button>
      <Button loading>{t('save')}</Button>
      <Dropdown trigger={t('actions')} items={['success', 'error'].map(key => ({
        label: t(key), onSelect: () => toast[key](t(key)),
      }))} />
    </div>
    <Modal title={t('dialog')} open={panel === 'modal'} onClose={close}><Fields /></Modal>
    <Drawer title={t('drawer')} open={panel === 'drawer'} onClose={close}>{t('sample')}</Drawer>
    <ConfirmDialog title={t('confirm')} open={panel === 'confirm'} onClose={close} onConfirm={close}>
      {t('example')}
    </ConfirmDialog>
  </Card>
}

function Examples() {
  const { t } = useTranslation()
  const [tab, setTab] = useState('empty')
  const [page, setPage] = useState(1)
  const tones = ['success', 'warning', 'info', 'error']
  const pageTones = tones.slice((page - 1) * 2, page * 2)
  return <div className="grid min-w-0 content-start gap-6">
    <Card title={t('table')}>
      <DataTable label={t('components')} rowKey="tone" rows={pageTones.map(tone => ({ tone }))}
        columns={[
          { key: 'tone', label: t('name'), render: tone => <code dir="ltr">{tone}</code> },
          { key: 'variant', label: t('status'), render: (_, row) => <Badge tone={row.tone} /> },
        ]} />
      <Pagination className="mt-4" meta={{ current_page: page, last_page: 2 }} onPageChange={setPage} />
    </Card>
    <Card title={t('feedback')}>
      <Tabs label={t('feedback')} value={tab} onChange={setTab}
        items={['empty', 'loading', 'error'].map(value => ({
          value, label: t(value), content: <DataTable rows={[]} loading={value === 'loading'} error={value === 'error'} />,
        }))} />
      <Skeleton lines={2} />
      <ProgressBar />
    </Card>
    <Card title={t('components')}>
      <div className="flex flex-wrap items-center gap-4">
        <Logo compact /><Avatar /><ThemeToggle /><LanguageSwitcher /><Loader />
      </div>
      <EmptyState />
      <ErrorMessage />
    </Card>
  </div>
}

function Library({ layout }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const picker = <Select label={t('layout')} value={layout}
    options={Object.keys(layouts).map(value => ({ value, label: t('navigation:' + value) }))}
    onChange={event => navigate('/__design/' + event.target.value)} />
  if (layout === 'auth') return <><h1>{t('preview')}</h1>{picker}<Badge>{t('example')}</Badge></>
  return <div className="grid min-w-0 grid-cols-1 gap-6 pb-8">
    <PageHeader title={t('preview')} actions={picker}
      breadcrumbs={<Breadcrumb items={[{ label: t('navigation:' + layout) }, { label: t('example') }]} />} />
    <div className="stagger grid grid-cols-2 gap-3 wide:grid-cols-4">
      {[BookOpen, Layers, SwatchBook, Type].map((Icon, i) =>
        <StatCard key={i} icon={<Icon size={20} />} className={i === 0 ? 'ink' : ''}
          label={t(['components','forms','theme','type'][i])} />)}
    </div>
    <Actions />
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title={t('forms')}><Fields /></Card>
      <Examples />
    </div>
  </div>
}

// Standalone component specimens only. No authentication state or feature routes.
export default function DesignPreview() {
  return <Routes>
    {Object.entries(layouts).map(([key, Layout]) =>
      <Route key={key} element={<Layout preview />}>
        <Route path={key} element={<Library layout={key} />} />
        {key === 'instructor' && <Route index element={<Library layout={key} />} />}
      </Route>)}
  </Routes>
}
