import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import api from '../../../api/axios'
import { getEnrolledCourseIds, enrollInCourse } from '../api/enrollments'
import Badge from '../../../components/common/Badge'
import Button from '../../../components/common/Button'
import SearchInput from '../../../components/forms/SearchInput'
import PageHeader from '../../../components/common/PageHeader'
import Loader from '../../../components/feedback/Loader'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import EmptyState from '../../../components/feedback/EmptyState'
import Pagination from '../../../components/tables/Pagination'
import CourseCard from '../components/CourseCard'
import CourseFilterSelect from '../components/CourseFilterSelect'

export default function ExploreCoursesPage() {
    const { t } = useTranslation()
    const [searchInput, setSearchInput] = useState('')
    const [categoryId, setCategoryId] = useState('')
    const [levelId, setLevelId] = useState('')
    const [query, setQuery] = useState({ page: 1, search: '' })
    const [pageData, setPageData] = useState(null)
    const [hasError, setHasError] = useState(false)

    const [enrolledIds, setEnrolledIds] = useState(null)
    const [enrollmentError, setEnrollmentError] = useState('')
    const [enrollingId, setEnrollingId] = useState(null)
    const [attempt, setAttempt] = useState(0)

    // The student's enrollments do not change when searching the catalog.
    useEffect(() => {
        let active = true

        async function loadEnrollments() {
            try {
                const ids = await getEnrolledCourseIds()

                if (active) {
                    setEnrolledIds(ids)
                }
            } catch (error) {
                if (!active) return

                const status = error.response?.status

                if (status === 401 || status === 419) {
                    setEnrollmentError('validation:enrollmentSignIn')
                } else if (status === 403) {
                    setEnrollmentError('validation:studentAccess')
                } else {
                    setEnrollmentError('validation:enrollmentListFailed')
                }
            }
        }

        loadEnrollments()

        return () => {
            active = false
        }
    }, [attempt])

    useEffect(() => {
        let active = true

        async function loadCourses() {
            try {
                const response = await api.get('/api/courses', {
                    params: {
                        page: query.page,
                        per_page: 6,
                        search: query.search,
                        category_id: categoryId || undefined,
                        level_id: levelId || undefined,
                    },
                })

                if (active) {
                    setPageData(response.data.data)
                }
            } catch {
                if (active) {
                    setHasError(true)
                }
            }
        }

        loadCourses()

        return () => {
            active = false
        }
    }, [query, categoryId, levelId])

    function retryEnrollments() {
        setEnrollmentError('')
        setAttempt(attempt + 1)
    }

    async function handleEnroll(courseId) {
        if (enrollingId !== null) return

        setEnrollingId(courseId)

        try {
            await enrollInCourse(courseId)
            setEnrolledIds(enrolledIds.concat(courseId))
            toast.success(t('enrollmentSuccess'))
        } catch (error) {
            const status = error.response?.status

            if (status === 409) {
                // The student may have enrolled from another tab.
                setEnrolledIds(enrolledIds.concat(courseId))
                toast(t('alreadyEnrolled'))
            } else if (status === 401 || status === 419) {
                setEnrolledIds(null)
                setEnrollmentError('validation:enrollmentSignIn')
            } else if (status === 403) {
                toast.error(t('validation:enrollmentDenied'))
            } else if (status === 404) {
                toast.error(t('validation:courseUnavailable'))
            } else {
                toast.error(t('validation:enrollmentFailed'))
            }
        } finally {
            setEnrollingId(null)
        }
    }

    function updateQuery(page, search) {
        setPageData(null)
        setHasError(false)
        setQuery({ page: page, search: search })
    }

    function handleSearch(event) {
        event.preventDefault()
        updateQuery(1, searchInput.trim())
    }

    function handleInputChange(event) {
        const value = event.target.value
        setSearchInput(value)

        if (value === '' && query.search !== '') {
            updateQuery(1, '')
        }
    }

    function changeCategory(event) {
        setCategoryId(event.target.value)
        updateQuery(1, query.search)
    }

    function changeLevel(event) {
        setLevelId(event.target.value)
        updateQuery(1, query.search)
    }

    function resetFilters() {
        setSearchInput('')
        setCategoryId('')
        setLevelId('')
        updateQuery(1, '')
    }

    function changePage(newPage) {
        updateQuery(newPage, query.search)
    }

    const courses = pageData?.data || []
    const loading = !pageData && !hasError

    return (
        <div className="space-y-6">
            <PageHeader title={t('exploreCourses')} />

            <form
                role="search"
                onSubmit={handleSearch}
                className="grid gap-3 sm:grid-cols-2 sm:items-end wide:grid-cols-[1.4fr_1fr_1fr_auto]"
            >
                <div className="min-w-0 sm:col-span-2 wide:col-span-1">
                    <SearchInput
                        name="search"
                        value={searchInput}
                        onChange={handleInputChange}
                        placeholder={t('courseSearchHint')}
                        maxLength={200}
                    />
                </div>

                <CourseFilterSelect
                    url="/api/categories"
                    label={t('courseCategory')}
                    allLabel={t('allCategories')}
                    namesKey="categoryNames"
                    value={categoryId}
                    onChange={changeCategory}
                />

                <CourseFilterSelect
                    url="/api/levels"
                    label={t('courseLevel')}
                    allLabel={t('allLevels')}
                    namesKey="levelNames"
                    value={levelId}
                    onChange={changeLevel}
                />

                <div className="flex flex-wrap gap-2 sm:col-span-2 wide:col-span-1">
                    <Button type="submit" className="min-h-12 flex-1">
                        {t('search')}
                    </Button>
                    <Button type="button" variant="outline" onClick={resetFilters} className="min-h-12">
                        {t('resetFilters')}
                    </Button>
                </div>
            </form>

            {enrollmentError && (
                <div className="flex flex-wrap items-center gap-3">
                    <ErrorMessage>{t(enrollmentError)}</ErrorMessage>
                    <Button variant="outline" onClick={retryEnrollments}>
                        {t('retry')}
                    </Button>
                </div>
            )}

            {!enrollmentError && enrolledIds === null && (
                <p role="status" className="text-sm text-muted">{t('checkingEnrollment')}</p>
            )}

            {loading && <Loader />}
            {hasError && <ErrorMessage />}
            {pageData && courses.length === 0 && <EmptyState />}

            <div className="grid gap-4 sm:grid-cols-2 wide:grid-cols-3">
                {courses.map(function (course) {
                    const courseId = Number(course.id)
                    const isEnrolled = enrolledIds?.includes(courseId)
                    let levelText = ''

                    if (course.level) {
                        const name = course.level.name
                        levelText = t('levelNames.' + name, name)
                    }

                    let categoryText = ''

                    if (course.category) {
                        const name = course.category.name
                        categoryText = t('categoryNames.' + name, name)
                    }

                    return (
                        <CourseCard key={course.id} course={course} level={levelText}>
                            <div className="mt-auto flex flex-wrap justify-between gap-2 border-t border-border pt-3 text-sm text-muted">
                                <bdi>{course.instructor?.name}</bdi>
                                <bdi>{categoryText}</bdi>
                            </div>
                            {isEnrolled && (
                                <Badge tone="success" className="self-start">
                                    {t('alreadyEnrolled')}
                                </Badge>
                            )}

                            {enrolledIds !== null && !isEnrolled && (
                                <Button
                                    fullWidth
                                    loading={enrollingId === courseId}
                                    disabled={enrollingId !== null}
                                    onClick={() => handleEnroll(courseId)}
                                    aria-label={t('enrollInCourse', { title: course.title })}
                                >
                                    {t('enroll')}
                                </Button>
                            )}
                        </CourseCard>
                    )
                })}
            </div>

            {pageData && (
                <Pagination meta={pageData} onPageChange={changePage} />
            )}
        </div>
    )
}
