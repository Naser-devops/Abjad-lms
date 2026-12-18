import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../../components/common/PageHeader'
import SearchInput from '../../../../components/forms/SearchInput'
import Select from '../../../../components/forms/Select'
import DataTable from '../../../../components/tables/DataTable'
import Pagination from '../../../../components/tables/Pagination'
import api from '../../../../api/axios'

function AllUsersPage() {
    const { t, i18n } = useTranslation('adminDashboard')
    const [search, setSearch] = useState('')
    const [selectedRole, setSelectedRole] = useState('')
    const [selectedStatus, setSelectedStatus] = useState('')
    const [currentPage, setCurrentPage] = useState(1)
    const [users, setUsers] = useState([])
    const [meta, setMeta] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const perPage = 10

    useEffect(() => {
        const controller = new AbortController()
        const timer = setTimeout(async () => {
            try {
                const response = await api.get('/admin/users', {
                    signal: controller.signal,
                    params: {
                        search: search.trim() || undefined,
                        role: selectedRole || undefined,
                        status: selectedStatus || undefined,
                        page: currentPage,
                        per_page: perPage,
                    },
                })
                if (controller.signal.aborted) return
                const pagination = response.data.data
                if (!pagination || !Array.isArray(pagination.data)) throw new Error('Invalid response')
                setUsers(pagination.data)
                setMeta(pagination)
            } catch (requestError) {
                if (controller.signal.aborted) return
                setUsers([])
                setMeta(null)
                setError(requestError.response?.status === 401 ? 'authRequired' : 'loadError')
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }, 300)
        return () => {
            clearTimeout(timer)
            controller.abort()
        }
    }, [search, selectedRole, selectedStatus, currentPage])

    function updateFilter(setter, value) {
        setLoading(true)
        setError('')
        setter(value)
        setCurrentPage(1)
    }

    function changePage(page) {
        setLoading(true)
        setError('')
        setCurrentPage(page)
    }

    function formatDate(value) {
        const date = new Date(value)
        return value && !Number.isNaN(date.getTime())
            ? new Intl.DateTimeFormat(i18n.resolvedLanguage || 'en', { dateStyle: 'medium' }).format(date)
            : '—'
    }

    const columns = [
        { key: 'name', label: t('users.name') },
        { key: 'email', label: t('users.email') },
        { key: 'role', label: t('users.role'), render: value => t(`users.roles.${value}`, { defaultValue: value }) },
        { key: 'status', label: t('users.status'), render: value => t(`users.statuses.${value}`, { defaultValue: value }) },
        { key: 'created_at', label: t('users.joined'), render: formatDate },
    ]

    return (
        <div className="space-y-6">
            <PageHeader title={t('users.title')} />
            <div className="flex flex-wrap items-center gap-4">
                <div className="w-full max-w-sm">
                    <SearchInput placeholder={t('users.search')} value={search}
                        onChange={event => updateFilter(setSearch, event.target.value)} />
                </div>
                <div className="w-full sm:w-48">
                    <Select label={t('users.role')} value={selectedRole}
                        onChange={event => updateFilter(setSelectedRole, event.target.value)}
                        options={[
                            { value: '', label: t('users.allRoles') },
                            { value: 'student', label: t('users.roles.student') },
                            { value: 'instructor', label: t('users.roles.instructor') },
                        ]} />
                </div>
                <div className="w-full sm:w-48">
                    <Select label={t('users.status')} value={selectedStatus}
                        onChange={event => updateFilter(setSelectedStatus, event.target.value)}
                        options={[
                            { value: '', label: t('users.allStatuses') },
                            { value: 'active', label: t('users.statuses.active') },
                            { value: 'suspended', label: t('users.statuses.suspended') },
                        ]} />
                </div>
            </div>
            <DataTable columns={columns} rows={users} rowKey={row => `${row.role}-${row.id}`}
                loading={loading} error={error ? t(`users.${error}`) : undefined} />
            {meta && !loading && <Pagination meta={meta} onPageChange={changePage} />}
        </div>
    )
}

export default AllUsersPage
