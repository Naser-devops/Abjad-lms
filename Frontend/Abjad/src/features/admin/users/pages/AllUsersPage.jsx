
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import PageHeader from '../../../../components/common/PageHeader'
import SearchInput from '../../../../components/forms/SearchInput'
import Select from '../../../../components/forms/Select'
import DataTable from '../../../../components/tables/DataTable'
import Pagination from '../../../../components/tables/Pagination'

function AllUsersPage() {
    const { t } = useTranslation('adminUsers')

    // Search and filter states
    const [search, setSearch] = useState('')
    const [selectedRole, setSelectedRole] = useState('')
    const [selectedStatus, setSelectedStatus] = useState('')
    const [currentPage, setCurrentPage] = useState(1)

    // Number of users per page
    const perPage = 10

    // Temporary users data
    const users = [
        {
            id: 1,
            name: 'Ahmad Ali',
            email: 'ahmad@example.com',
            role: 'Student',
            status: 'Active',
            joinedAt: '2026-12-01',
        },
        {
            id: 2,
            name: 'Sara Khaled',
            email: 'sara@example.com',
            role: 'Instructor',
            status: 'Active',
            joinedAt: '2026-11-20',
        },
        {
            id: 3,
            name: 'Omar Samir',
            email: 'omar@example.com',
            role: 'Student',
            status: 'Pending',
            joinedAt: '2026-12-10',
        },
    ]

    // Table columns
    const columns = [
        { key: 'name', label: 'Name' },
        { key: 'email', label: 'Email' },
        { key: 'role', label: 'Role' },
        { key: 'status', label: 'Status' },
        { key: 'joinedAt', label: 'Joined At' },
    ]

    // Filter users based on search, role, and status
    const filteredUsers = users.filter((user) => {
        const matchesSearch =
            user.name.toLowerCase().includes(search.toLowerCase()) ||
            user.email.toLowerCase().includes(search.toLowerCase())

        const matchesRole =
            selectedRole === '' || user.role === selectedRole

        const matchesStatus =
            selectedStatus === '' || user.status === selectedStatus

        return matchesSearch && matchesRole && matchesStatus
    })

    // Pagination
    const totalPages = Math.ceil(filteredUsers.length / perPage)

    const paginatedUsers = filteredUsers.slice(
        (currentPage - 1) * perPage,
        currentPage * perPage
    )

    const paginationMeta = {
        current_page: currentPage,
        last_page: totalPages,
    }

    return (
        <div className="space-y-6">
            <PageHeader title={t('title')} />

            {/* Search and Filters */}
            <div className="flex flex-wrap items-center gap-4">
                <div className="w-full max-w-sm">
                    <SearchInput
                        placeholder="Search users..."
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value)
                            setCurrentPage(1)
                        }}
                    />
                </div>

                <div className="w-full sm:w-48">
                    <Select
                        aria-label="Filter by role"
                        value={selectedRole}
                        onChange={(e) => {
                            setSelectedRole(e.target.value)
                            setCurrentPage(1)
                        }}
                        options={[
                            { value: '', label: 'All Roles' },
                            { value: 'Student', label: 'Student' },
                            { value: 'Instructor', label: 'Instructor' },
                            { value: 'Admin', label: 'Admin' },
                        ]}
                    />
                </div>

                <div className="w-full sm:w-48">
                    <Select
                        aria-label="Filter by status"
                        value={selectedStatus}
                        onChange={(e) => {
                            setSelectedStatus(e.target.value)
                            setCurrentPage(1)
                        }}
                        options={[
                            { value: '', label: 'All Statuses' },
                            { value: 'Active', label: 'Active' },
                            { value: 'Pending', label: 'Pending' },
                            { value: 'Suspended', label: 'Suspended' },
                        ]}
                    />
                </div>
            </div>

            {/* Users Table */}
            <DataTable
                columns={columns}
                rows={paginatedUsers}
            />

            {/* Pagination */}
            <Pagination
                meta={paginationMeta}
                onPageChange={setCurrentPage}
            />
        </div>
    )
}

export default AllUsersPage
