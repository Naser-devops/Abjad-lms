import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router-dom'
import { courseReturnPath } from '../../auth/courseReturnPath'
import Button from '../../../components/common/Button'
import Card from '../../../components/common/Card'
import PageHeader from '../../../components/common/PageHeader'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import Loader from '../../../components/feedback/Loader'
import formatDate from '../../../utils/formatDate'
import CourseCard from '../components/CourseCard'
import { getPlacementResult } from '../api/placement'

export default function PlacementResultPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { state } = useLocation()
  const course = courseReturnPath(state?.course)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errorKey, setErrorKey] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let active = true

    async function loadResult() {
      try {
        const data = await getPlacementResult()
        if (active) setResult(data)
      } catch (error) {
        if (!active) return
        const status = error.response?.status
        if (status === 401 || status === 419) {
          setErrorKey('validation:placementSignIn')
        } else if (status === 403) {
          setErrorKey('validation:placementAccess')
        } else if (!error.response) {
          setErrorKey('validation:placementNetwork')
        } else {
          setErrorKey('validation:placementCheckFailed')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadResult()
    return () => { active = false }
  }, [reload])

  function retry() {
    setLoading(true)
    setErrorKey('')
    setReload(reload + 1)
  }

  const attempt = result?.attempt
  const level = result?.level
  const courses = result?.recommended_courses || []
  let levelName = '—'
  if (level?.name) levelName = t('levelNames.' + level.name, level.name)

  return (
    <div className="space-y-6">
      <PageHeader title={t('placementResultTitle')} />
      {loading && <Loader label={t('placementLoadingResult')} />}
      {errorKey && !loading && (
        <div className="space-y-3">
          <ErrorMessage>{t(errorKey)}</ErrorMessage>
          <Button variant="outline" onClick={retry}>{t('retry')}</Button>
        </div>
      )}
      {!loading && !errorKey && !attempt && (
        <EmptyState
          title={t('placementNoResult')}
          action={<Button onClick={() => navigate('/student/placement-test', { state: { course } })}>{t('placementStart')}</Button>}
        />
      )}
      {attempt?.assessment_variant === 'without_audio' && <p className="rounded-md bg-surface-hover p-4">{t('common:ux.placementWithoutAudioResult')}</p>}
      {!loading && !errorKey && attempt && (
        <>
          <Card className="max-w-3xl space-y-4">
            <p className="font-semibold text-heading">{t('placementLevelUpdated')}</p>
            <dl className="grid gap-4 sm:grid-cols-3">
              <div><dt className="text-sm text-muted">{t('placementAssignedLevel')}</dt><dd className="text-xl font-semibold text-heading">{levelName}</dd></div>
              <div><dt className="text-sm text-muted">{t('placementScore')}</dt><dd className="text-xl font-semibold text-heading">{attempt.score != null ? Number(attempt.score) + '%' : '—'}</dd></div>
              <div><dt className="text-sm text-muted">{t('submittedOn')}</dt><dd className="font-semibold text-heading">{attempt.submitted_at ? formatDate(attempt.submitted_at) : '—'}</dd></div>
            </dl>
          </Card>
          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-heading">{t('recommendedCourses')}</h2>
            {courses.length === 0 && <EmptyState title={t('noRecommendations')} />}
            <div className="grid gap-4 sm:grid-cols-2 wide:grid-cols-3">
              {courses.map(function (course) {
                return <CourseCard key={course.id} course={course} level={levelName} />
              })}
            </div>
          </section>
          <div className="flex flex-wrap gap-3">
            {course && <Button variant="outline" onClick={() => navigate(course)}>{t('placementReturnCourse')}</Button>}
            <Button onClick={() => navigate('/student/dashboard')}>{t('placementBackDashboard')}</Button>
            <Button variant="outline" onClick={() => navigate('/student/explore-courses')}>{t('exploreCourses')}</Button>
          </div>
        </>
      )}
    </div>
  )
}
