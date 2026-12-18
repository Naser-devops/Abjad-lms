import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../../../api/axios'
import Avatar from '../../../components/common/Avatar'
import Button from '../../../components/common/Button'
import Card from '../../../components/common/Card'
import PageHeader from '../../../components/common/PageHeader'
import ConfirmDialog from '../../../components/feedback/ConfirmDialog'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import Loader from '../../../components/feedback/Loader'
import Pagination from '../../../components/tables/Pagination'
import formatDate from '../../../utils/formatDate'
import { getEnrollment } from '../api/coursePlayer'
import { getStudentProfile } from '../api/profile'
import { createReview, deleteReview, getCourseReviews, getReviewCourse, updateReview } from '../api/reviews'
import ReviewForm from '../components/ReviewForm'
import StarRating from '../components/StarRating'

function reviewImageUrl(image) {
  if (typeof image !== 'string' || !image.trim()) return ''
  try {
    const path = image.trim()
    if (path.startsWith('//') || path.includes('\\')) return ''
    if (/^https?:\/\//i.test(path)) return new URL(path).href
    if (/^[a-z][a-z\d+.-]*:/i.test(path)) return ''
    const origin = new URL(api.getUri({ url: '/' }), window.location.origin).origin
    if (path.startsWith('/') || path.startsWith('storage/')) return new URL(path, origin + '/').href
    return new URL('/storage/' + path, origin).href
  } catch {
    return ''
  }
}

function ReviewItem({ review }) {
  const { t } = useTranslation()
  const [imageFailed, setImageFailed] = useState(false)
  const image = reviewImageUrl(review.user?.image)
  return (
    <Card className="space-y-3">
      <div className="flex items-center gap-3" onErrorCapture={() => setImageFailed(true)}>
        <Avatar name={review.user?.name} src={imageFailed ? undefined : image || undefined} />
        <div>
          {review.user?.name && <p dir="auto" className="font-semibold text-heading">{review.user.name}</p>}
          {review.created_at && <p className="text-sm text-muted">{formatDate(review.created_at)}</p>}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <StarRating readOnly label={t('reviewCourseRating')} value={review.course_rating} />
        <StarRating readOnly label={t('reviewInstructorRating')} value={review.instructor_rating} />
      </div>
      {review.comment && <p dir="auto" className="whitespace-pre-wrap text-text">{review.comment}</p>}
    </Card>
  )
}

export default function CourseReviewsPage() {
  const { t } = useTranslation()
  const { enrollmentId } = useParams()
  const [course, setCourse] = useState(null)
  const [studentId, setStudentId] = useState(null)
  const [ownReview, setOwnReview] = useState(null)
  const [ownershipKnown, setOwnershipKnown] = useState(false)
  const [ownershipLoading, setOwnershipLoading] = useState(true)
  const [ratings, setRatings] = useState(null)
  const [reviewPage, setReviewPage] = useState(null)
  const [loading, setLoading] = useState(true)
  const [pageLoading, setPageLoading] = useState(false)
  const [errorKey, setErrorKey] = useState('')
  const [listError, setListError] = useState('')
  const [actionError, setActionError] = useState('')
  const [editing, setEditing] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [reload, setReload] = useState(0)
  const [previousEnrollment, setPreviousEnrollment] = useState(enrollmentId)
  const mounted = useRef(true)
  const requestVersion = useRef(0)
  const mutationLock = useRef(false)

  if (previousEnrollment !== enrollmentId) {
    setPreviousEnrollment(enrollmentId)
    setCourse(null)
    setStudentId(null)
    setOwnReview(null)
    setOwnershipKnown(false)
    setOwnershipLoading(true)
    setRatings(null)
    setReviewPage(null)
    setLoading(true)
    setPageLoading(false)
    setErrorKey('')
    setListError('')
    setActionError('')
    setEditing(false)
    setDeleteOpen(false)
    setBusy(false)
  }

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      requestVersion.current += 1
      mutationLock.current = false
    }
  }, [enrollmentId])

  useEffect(() => {
    let active = true
    async function loadReviews() {
      try {
        const enrollment = await getEnrollment(enrollmentId)
        if (!active) return
        if (enrollment.course?.status === 'archived') {
          setCourse(enrollment.course)
          return
        }
        if (!enrollment.course?.id) throw new Error('Missing course information')
        const details = await getReviewCourse(enrollment.course.id)
        if (!active) return
        const first = await getCourseReviews(enrollment.course.id)
        if (!active) return
        setCourse(details)
        setRatings(first.ratings)
        setReviewPage(first.reviews)
        setLoading(false)

        // Ownership uses larger pages than the public list.
        try {
          const profile = await getStudentProfile()
          if (!active) return
          if (!profile.id) throw new Error('Missing account information')
          setStudentId(profile.id)
          let own = null
          let known = true
          let finished = false
          let result = first
          for (const review of first.reviews.data) {
            if (String(review.user_id) === String(profile.id)) {
              own = review
              break
            }
          }
          if (!own && first.reviews.last_page > 1) result = await getCourseReviews(enrollment.course.id, 1, 100)
          for (let page = 1; !own && page <= 100; page++) {
            if (!active) return
            if (!Array.isArray(result.reviews.data)) throw new Error('Invalid review page')
            for (const review of result.reviews.data) {
              if (review.user_id == null) known = false
              if (String(review.user_id) === String(profile.id)) {
                own = review
                break
              }
            }
            if (own) break
            if (page === result.reviews.last_page) {
              finished = true
              break
            }
            if (page < 100) result = await getCourseReviews(enrollment.course.id, page + 1, 100)
          }
          if (!active) return
          setOwnReview(own)
          setOwnershipKnown(Boolean(own) || (known && finished))
        } catch {
          // Keep the public list available when ownership cannot be verified.
          if (active) setOwnershipKnown(false)
        } finally {
          if (active) setOwnershipLoading(false)
        }
      } catch (error) {
        if (!active) return
        const status = error.response?.status
        if (status === 401 || status === 419) setErrorKey('validation:reviewSignIn')
        else if (status === 403) setErrorKey('validation:reviewAccess')
        else if (status === 404) setErrorKey('validation:reviewNotFound')
        else if (!error.response) setErrorKey('validation:reviewNetwork')
        else setErrorKey('validation:reviewLoadFailed')
      } finally {
        if (active) setLoading(false)
      }
    }
    loadReviews()
    return () => { active = false }
  }, [enrollmentId, reload])

  function refresh() {
    setLoading(true)
    setErrorKey('')
    setListError('')
    setActionError('')
    setEditing(false)
    setDeleteOpen(false)
    setOwnReview(null)
    setOwnershipKnown(false)
    setOwnershipLoading(true)
    setReload(reload + 1)
  }

  async function changePage(newPage) {
    if (!course || pageLoading || busy) return
    const version = requestVersion.current
    setPageLoading(true)
    setListError('')
    try {
      const data = await getCourseReviews(course.id, newPage)
      if (!mounted.current || version !== requestVersion.current) return
      setReviewPage(data.reviews)
      setRatings(data.ratings)
    } catch {
      if (mounted.current && version === requestVersion.current) setListError('validation:reviewLoadFailed')
    } finally {
      if (mounted.current && version === requestVersion.current) setPageLoading(false)
    }
  }

  function mutationError(error) {
    const status = error.response?.status
    if (status === 401 || status === 419) return 'validation:reviewSignIn'
    if (status === 403) return 'validation:reviewAccess'
    if (status === 404) return 'validation:reviewNotFound'
    if (status === 422) return 'validation:reviewRatings'
    if (status === 409) return 'validation:reviewConflict'
    if (!error.response) return 'validation:reviewNetwork'
    return 'validation:reviewSaveFailed'
  }

  async function saveReview(data) {
    if (mutationLock.current || pageLoading || !ownershipKnown || !course) return
    if (ownReview && String(ownReview.user_id) !== String(studentId)) return
    const version = requestVersion.current
    mutationLock.current = true
    setBusy(true)
    setActionError('')
    try {
      if (ownReview) await updateReview(ownReview.id, data)
      else await createReview(course.id, data)
      if (!mounted.current || version !== requestVersion.current) return
      toast.success(t('reviewSaved'))
      refresh()
    } catch (error) {
      if (!mounted.current || version !== requestVersion.current) return
      if (!ownReview && error.response?.status === 409 && error.response?.data?.message === 'Already reviewed.') {
        toast(t('validation:reviewDuplicate'))
        refresh()
      } else setActionError(mutationError(error))
    } finally {
      if (version === requestVersion.current) {
        mutationLock.current = false
        if (mounted.current) setBusy(false)
      }
    }
  }

  async function removeReview() {
    if (mutationLock.current || !ownershipKnown || !ownReview || String(ownReview.user_id) !== String(studentId)) return
    const version = requestVersion.current
    mutationLock.current = true
    setBusy(true)
    setActionError('')
    try {
      await deleteReview(ownReview.id)
      if (!mounted.current || version !== requestVersion.current) return
      setDeleteOpen(false)
      toast.success(t('reviewDeleted'))
      refresh()
    } catch (error) {
      if (!mounted.current || version !== requestVersion.current) return
      setDeleteOpen(false)
      setActionError(mutationError(error))
    } finally {
      if (version === requestVersion.current) {
        mutationLock.current = false
        if (mounted.current) setBusy(false)
      }
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title={course && !loading ? <bdi>{course.title}</bdi> : t('courseReviews')} />
      {loading && <Loader label={t('reviewLoading')} />}
      {errorKey && <div className="space-y-3"><ErrorMessage>{t(errorKey)}</ErrorMessage><Button variant="outline" onClick={refresh}>{t('retry')}</Button></div>}
      {!loading && !errorKey && course?.status === 'archived' && <ErrorMessage>{t('validation:reviewArchived')}</ErrorMessage>}
      {!loading && !errorKey && course && course.status !== 'archived' && <>
        {course.instructor?.name && <p dir="auto" className="text-muted">{t('reviewInstructor')} <bdi>{course.instructor.name}</bdi></p>}
        <Card className="grid gap-4 sm:grid-cols-2">
          <StarRating readOnly label={t('reviewCourseRating')} value={ratings?.course} />
          <StarRating readOnly label={t('reviewInstructorRating')} value={ratings?.instructor} />
          {reviewPage && <p className="text-sm text-muted sm:col-span-2">{t('reviewTotal', { count: reviewPage.total })}</p>}
        </Card>
        <Card title={t('myReview')} className="space-y-3">
          {ownershipLoading && <Loader />}
          {!ownershipLoading && !ownershipKnown && <div className="space-y-2">
            <ErrorMessage>{t('validation:reviewOwnership')}</ErrorMessage>
            <Button variant="outline" onClick={refresh}>{t('retry')}</Button>
          </div>}
          {ownershipKnown && (!ownReview || editing) && <ReviewForm key={ownReview?.id || 'new'} review={ownReview}
            saving={busy || pageLoading} serverError={actionError} onSave={saveReview} onCancel={editing ? () => setEditing(false) : undefined} />}
          {ownershipKnown && ownReview && !editing && <>
            <div className="grid gap-3 sm:grid-cols-2">
              <StarRating readOnly label={t('reviewCourseRating')} value={ownReview.course_rating} />
              <StarRating readOnly label={t('reviewInstructorRating')} value={ownReview.instructor_rating} />
            </div>
            {ownReview.comment && <p dir="auto" className="whitespace-pre-wrap">{ownReview.comment}</p>}
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" disabled={busy || pageLoading} onClick={() => { setActionError(''); setEditing(true) }}>{t('edit')}</Button>
              <Button variant="danger" disabled={busy || pageLoading} onClick={() => setDeleteOpen(true)}>{t('remove')}</Button>
            </div>
          </>}
          {actionError && !editing && ownReview && <ErrorMessage>{t(actionError)}</ErrorMessage>}
          {actionError && <Button variant="outline" disabled={busy || pageLoading} onClick={refresh}>{t('retry')}</Button>}
        </Card>
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-heading">{t('courseReviews')}</h2>
          {listError && <ErrorMessage>{t(listError)}</ErrorMessage>}
          {pageLoading && <Loader />}
          {!pageLoading && reviewPage?.data.length === 0 && <EmptyState title={t('reviewNone')} />}
          {!pageLoading && reviewPage?.data.map(review => <ReviewItem key={review.id} review={review} />)}
          {reviewPage && <Pagination meta={reviewPage} disabled={pageLoading || busy} onPageChange={changePage} />}
        </section>
      </>}
      <div className="flex flex-wrap gap-3">
        <Link className="font-semibold text-primary underline" to="/student/my-courses">{t('backToMyCourses')}</Link>
        {course && <Link className="font-semibold text-primary underline" to={'/student/my-courses/' + enrollmentId + '/play'}>{t('reviewBackCourse')}</Link>}
      </div>
      <ConfirmDialog open={deleteOpen} title={t('reviewDeleteTitle')} confirmLabel={t('remove')} busy={busy}
        onClose={() => { if (!busy) setDeleteOpen(false) }} onConfirm={removeReview}>
        <p>{t('reviewDeleteConfirm')}</p>
      </ConfirmDialog>
    </div>
  )
}
