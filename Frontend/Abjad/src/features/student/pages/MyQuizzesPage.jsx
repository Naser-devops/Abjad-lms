import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../../../components/common/Badge'
import Button from '../../../components/common/Button'
import Card from '../../../components/common/Card'
import PageHeader from '../../../components/common/PageHeader'
import SearchInput from '../../../components/forms/SearchInput'
import Select from '../../../components/forms/Select'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import Loader from '../../../components/feedback/Loader'
import Pagination from '../../../components/tables/Pagination'
import { getCourseQuizzes, getQuizEnrollments } from '../api/quizzes'

export default function MyQuizzesPage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const requestedCourse = params.get('courseId') || ''
  const [enrollments, setEnrollments] = useState(null)
  const [courseId, setCourseId] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [quizPage, setQuizPage] = useState(null)
  const [errorKey, setErrorKey] = useState('')
  const [listError, setListError] = useState('')
  const [reload, setReload] = useState(0)
  const [enrollmentReload, setEnrollmentReload] = useState(0)

  useEffect(() => {
    let active = true
    async function loadEnrollments() {
      try {
        const data = await getQuizEnrollments()
        if (!active) return
        setEnrollments(data)
        setErrorKey('')
        let selected = data.find(enrollment => String(enrollment.course_id) === requestedCourse)
        if (!selected && data.length > 0) selected = data[0]
        const id = selected ? String(selected.course_id) : ''
        setQuizPage(null)
        setListError('')
        setSearchInput('')
        setSearch('')
        setPage(1)
        setCourseId(id)
        setReload(value => value + 1)
      } catch (error) {
        if (!active) return
        if (error.response?.status === 401 || error.response?.status === 419) setErrorKey('validation:quizSignIn')
        else if (error.response?.status === 403) setErrorKey('validation:quizAccess')
        else setErrorKey('validation:quizLoadFailed')
      }
    }
    loadEnrollments()
    return () => { active = false }
  }, [requestedCourse, enrollmentReload])

  useEffect(() => {
    if (!courseId) return
    let active = true
    async function loadQuizzes() {
      try {
        const data = await getCourseQuizzes(courseId, page, search)
        if (active) setQuizPage(data)
      } catch (error) {
        if (!active) return
        const status = error.response?.status
        if (status === 401 || status === 419) setListError('validation:quizSignIn')
        else if (status === 403) setListError('validation:quizAccess')
        else if (status === 404) setListError('validation:quizNotFound')
        else if (!error.response) setListError('validation:quizNetwork')
        else setListError('validation:quizLoadFailed')
      }
    }
    loadQuizzes()
    return () => { active = false }
  }, [courseId, page, search, reload])

  function changeCourse(event) {
    const id = event.target.value
    setQuizPage(null)
    setListError('')
    setSearchInput('')
    setSearch('')
    setPage(1)
    setParams({ courseId: id })
  }

  function searchQuizzes(event) {
    event.preventDefault()
    setQuizPage(null)
    setListError('')
    setPage(1)
    setSearch(searchInput.trim())
    setReload(reload + 1)
  }

  function changePage(newPage) {
    setQuizPage(null)
    setListError('')
    setPage(newPage)
  }

  function retry() {
    setErrorKey('')
    setListError('')
    setQuizPage(null)
    if (errorKey) setEnrollmentReload(enrollmentReload + 1)
    setReload(reload + 1)
  }

  const enrollment = enrollments?.find(item => String(item.course_id) === courseId)
  const requestedEnrollment = enrollments?.find(item => String(item.course_id) === requestedCourse) || enrollments?.[0]
  const showingCurrentCourse = String(requestedEnrollment?.course_id || '') === courseId
  const quizzes = showingCurrentCourse ? quizPage?.data || [] : []

  return (
    <div className="space-y-6">
      <PageHeader title={t('navigation:myQuizzes')} />
      {errorKey && <div className="space-y-3"><ErrorMessage>{t(errorKey)}</ErrorMessage><Button variant="outline" onClick={retry}>{t('retry')}</Button></div>}
      {!enrollments && !errorKey && <Loader />}
      {enrollments && enrollments.length === 0 && <EmptyState title={t('noEnrolledCourses')} />}
      {enrollments && enrollments.length > 0 && (
        <>
          <Select label={t('quizCourse')} value={courseId} onChange={changeCourse}>
            {enrollments.map(item => <option key={item.id} value={item.course_id}>{item.course.title}</option>)}
          </Select>
          <form onSubmit={searchQuizzes} role="search" className="flex flex-wrap items-end gap-3">
            <SearchInput value={searchInput} onChange={event => setSearchInput(event.target.value)} maxLength={200} />
            <Button type="submit">{t('search')}</Button>
          </form>
          {showingCurrentCourse && listError && <div className="space-y-3"><ErrorMessage>{t(listError)}</ErrorMessage><Button variant="outline" onClick={retry}>{t('retry')}</Button></div>}
          {((!showingCurrentCourse && !errorKey) || (showingCurrentCourse && !quizPage && !listError)) && <Loader />}
          {showingCurrentCourse && quizPage && quizzes.length === 0 && <EmptyState title={search ? t('quizNoMatches') : t('quizNone')} />}
          <div className="grid gap-4 md:grid-cols-2">
            {quizzes.map(function (quiz) {
              const path = '/student/courses/' + courseId + '/quizzes/' + quiz.id
              return (
                <Card key={quiz.id} className="space-y-3">
                  <h2 dir="auto" className="text-xl font-semibold text-heading">{quiz.title}</h2>
                  <p dir="auto" className="text-sm text-muted">{enrollment?.course.title}</p>
                  <div className="flex flex-wrap gap-2">
                    <Badge>{t('quizTypeNames.' + quiz.type, quiz.type)}</Badge>
                    {quiz.questions_count != null && <Badge>{t('quizQuestions', { count: quiz.questions_count })}</Badge>}
                    {quiz.max_attempts > 0 && <Badge>{t('quizMaxAttempts', { count: quiz.max_attempts })}</Badge>}
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <Link className="font-semibold text-primary underline" to={path}>{t('quizStart')}</Link>
                    <Link className="font-semibold text-primary underline" to={path + '/results'} state={{ enrollmentId: enrollment?.id }}>{t('quizHistory')}</Link>
                  </div>
                </Card>
              )
            })}
          </div>
          {showingCurrentCourse && quizPage && <Pagination meta={quizPage} onPageChange={changePage} />}
        </>
      )}
    </div>
  )
}
