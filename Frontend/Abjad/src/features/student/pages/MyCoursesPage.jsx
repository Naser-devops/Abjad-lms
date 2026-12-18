import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Play } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import api from '../../../api/axios'
import PageHeader from '../../../components/common/PageHeader'
import Badge from '../../../components/common/Badge'
import Button from '../../../components/common/Button'
import SearchInput from '../../../components/forms/SearchInput'
import Select from '../../../components/forms/Select'
import Loader from '../../../components/feedback/Loader'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import EmptyState from '../../../components/feedback/EmptyState'
import Pagination from '../../../components/tables/Pagination'
import formatDate from '../../../utils/formatDate'
import CourseCard from '../components/CourseCard'
import CourseProgress from '../components/CourseProgress'

export default function MyCoursesPage({ browsePath }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchInput, setSearchInput] = useState('')
  const [query, setQuery] = useState({ page: 1, search: '', status: '' })
  const [pageData, setPageData] = useState(null)
  const [errorKey, setErrorKey] = useState('')

  useEffect(() => {
    let active = true

    async function loadMyCourses() {
      try {
        const response = await api.get('/api/student/enrollments', {
          params: {
            page: query.page,
            per_page: 6,
            search: query.search || undefined,
            status: query.status || undefined,
          },
        })

        if (active) {
          setPageData(response.data.data)
        }
      } catch (error) {
        if (!active) return

        const status = error.response?.status

        if (status === 401 || status === 419) {
          setErrorKey('validation:myCoursesSignIn')
        } else if (status === 403) {
          setErrorKey('validation:myCoursesAccess')
        } else {
          setErrorKey('validation:failed')
        }
      }
    }

    loadMyCourses()

    return () => {
      active = false
    }
  }, [query])

  function updateQuery(page, search, status) {
    setPageData(null)
    setErrorKey('')
    setQuery({ page: page, search: search, status: status })
  }

  function handleSearch(event) {
    event.preventDefault()
    updateQuery(1, searchInput.trim(), query.status)
  }

  function handleInputChange(event) {
    const value = event.target.value
    setSearchInput(value)

    if (value === '' && query.search !== '') {
      updateQuery(1, '', query.status)
    }
  }

  function changeStatus(event) {
    const newStatus = event.target.value
    updateQuery(1, searchInput.trim(), newStatus)
  }

  function resetFilters() {
    setSearchInput('')
    updateQuery(1, '', '')
  }

  function changePage(newPage) {
    updateQuery(newPage, query.search, query.status)
  }

  const enrollments = pageData?.data || []
  const loading = !pageData && !errorKey
  const hasFilters = query.search !== '' || query.status !== ''

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('navigation:courses')}
        actions={
          <Link className="inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4" to={browsePath}>
            {t('exploreCourses')}
          </Link>
        }
      />

      <form
        role="search"
        onSubmit={handleSearch}
        className="grid gap-3 sm:grid-cols-2 sm:items-end wide:grid-cols-[2fr_1fr_auto]"
      >
        <SearchInput
          name="search"
          value={searchInput}
          onChange={handleInputChange}
          placeholder={t('myCoursesSearchHint')}
          maxLength={200}
        />

        <Select
          name="status"
          label={t('status')}
          value={query.status}
          onChange={changeStatus}
        >
          <option value="">{t('allStatuses')}</option>
          <option value="active">{t('courseActive')}</option>
          <option value="completed">{t('courseCompleted')}</option>
        </Select>

        <div className="flex flex-wrap gap-2 sm:col-span-2 wide:col-span-1">
          <Button type="submit" className="min-h-12 flex-1">
            {t('search')}
          </Button>
          <Button type="button" variant="outline" onClick={resetFilters} className="min-h-12">
            {t('resetFilters')}
          </Button>
        </div>
      </form>

      {loading && <Loader />}

      {errorKey && (
        <div className="flex flex-wrap items-center gap-3">
          <ErrorMessage>{t(errorKey)}</ErrorMessage>
          <Button variant="outline" onClick={() => changePage(query.page)}>
            {t('retry')}
          </Button>
        </div>
      )}

      {pageData && enrollments.length === 0 && (
        <EmptyState title={hasFilters ? t('noMatchingCourses') : t('noEnrolledCourses')} />
      )}

      <div className="grid gap-4 sm:grid-cols-2 wide:grid-cols-3">
        {enrollments.map(function (enrollment) {
          const course = enrollment.course
          const completed = enrollment.status === 'completed' && Number(course.lessons_count) > 0 &&
            Number(enrollment.completed_lessons_count) === Number(course.lessons_count)
          let actionLabel = t('continueLearning')

          if (completed) {
            actionLabel = t('reviewCourse')
          } else if (Number(enrollment.completed_lessons_count) === 0) {
            actionLabel = t('startLearning')
          }

          return (
            <CourseCard key={enrollment.id} course={course}>
              <div className="mt-auto flex flex-wrap gap-2">
                {completed && <Badge tone="success">{t('courseCompleted')}</Badge>}
                {!completed && <Badge tone="info">{t('courseActive')}</Badge>}
                {course.status === 'archived' && <Badge>{t('archived')}</Badge>}
              </div>

              <div className="space-y-2 border-t border-border pt-3 text-sm">
                <p className="flex flex-wrap justify-between gap-2">
                  <span className="text-muted">{t('enrolledOn')}</span>
                  <bdi>{formatDate(enrollment.enrolled_at)}</bdi>
                </p>
                <CourseProgress
                  course={course}
                  completedLessons={Number(enrollment.completed_lessons_count)}
                />
              </div>

              <Button
                fullWidth
                startIcon={<Play size={18} aria-hidden="true" />}
                aria-label={actionLabel + ' – ' + course.title}
                onClick={() => navigate(enrollment.id + '/play')}
              >
                {actionLabel}
              </Button>
              <Link className="font-semibold text-primary underline" to={'/student/my-courses/' + enrollment.id + '/reviews'}>
                {t('courseReviews')}
              </Link>
            </CourseCard>
          )
        })}
      </div>

      {pageData && <Pagination meta={pageData} onPageChange={changePage} />}
    </div>
  )
}
