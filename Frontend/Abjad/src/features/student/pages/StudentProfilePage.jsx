import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import api from '../../../api/axios'
import Avatar from '../../../components/common/Avatar'
import Badge from '../../../components/common/Badge'
import Card from '../../../components/common/Card'
import PageHeader from '../../../components/common/PageHeader'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import Loader from '../../../components/feedback/Loader'
import formatDate from '../../../utils/formatDate'
import { getPlacementResult } from '../api/placement'
import { getStudentProfile } from '../api/profile'

function getAvatarUrl(image) {
  if (typeof image !== 'string' || !image.trim()) return ''
  try {
    const path = image.trim()
    if (path.startsWith('//')) return ''
    const origin = new URL(api.getUri({ url: '/' }), window.location.origin).origin
    let url
    if (/^https?:\/\//i.test(path)) {
      url = new URL(path)
    } else {
      if (/^[a-z][a-z\d+.-]*:/i.test(path) || path.includes('\\')) return ''
      if (path.startsWith('/') || path.startsWith('storage/')) url = new URL(path, origin + '/')
      else url = new URL('/storage/' + path, origin)
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return ''
    return url.href
  } catch {
    return ''
  }
}

export default function StudentProfilePage() {
  const { t } = useTranslation()
  const [profile, setProfile] = useState(null)
  const [placement, setPlacement] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errorKey, setErrorKey] = useState('')
  const [placementError, setPlacementError] = useState(false)
  const [imageFailed, setImageFailed] = useState(false)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let active = true
    async function loadProfile() {
      try {
        const data = await getStudentProfile()
        if (!active) return
        setProfile(data)
        try {
          const result = await getPlacementResult()
          if (active) setPlacement(result)
        } catch {
          if (active) setPlacementError(true)
        }
      } catch (error) {
        if (!active) return
        const status = error.response?.status
        if (status === 401 || status === 419) setErrorKey('validation:profileSignIn')
        else if (status === 403) setErrorKey('validation:profileAccess')
        else if (!error.response) setErrorKey('validation:profileNetwork')
        else setErrorKey('validation:profileLoadFailed')
      } finally {
        if (active) setLoading(false)
      }
    }
    loadProfile()
    return () => { active = false }
  }, [reload])

  function retry() {
    setLoading(true)
    setErrorKey('')
    setPlacementError(false)
    setPlacement(null)
    setImageFailed(false)
    setReload(reload + 1)
  }

  let completed = null
  if (typeof profile?.placement_test_taken === 'boolean') completed = profile.placement_test_taken
  if (placement?.attempt) completed = true
  let levelName = t('profileMissing')
  if (placement?.level?.name) levelName = t('levelNames.' + placement.level.name, placement.level.name)
  const imageUrl = getAvatarUrl(profile?.image)

  return (
    <div className="space-y-6">
      <PageHeader title={t('navigation:profile')} />
      {loading && <Loader />}
      {errorKey && <div className="space-y-3"><ErrorMessage>{t(errorKey)}</ErrorMessage><button type="button" className="font-semibold text-primary underline" onClick={retry}>{t('retry')}</button></div>}
      {!loading && !errorKey && profile && (
        <>
          <Card className="space-y-4" title={t('profilePersonal')}>
            <div className="flex items-center gap-3" onErrorCapture={() => setImageFailed(true)}>
              <Avatar size={64} src={imageFailed ? undefined : imageUrl || undefined} name={profile.name} />
              <h3 dir="auto" className="text-xl font-semibold text-heading">{profile.name}</h3>
            </div>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div><dt className="text-sm text-muted">{t('profileEmail')}</dt><dd className="text-text"><bdi>{profile.email || t('profileMissing')}</bdi></dd></div>
              <div><dt className="text-sm text-muted">{t('profilePhone')}</dt><dd className="text-text"><bdi>{profile.phone || t('profileMissing')}</bdi></dd></div>
              <div><dt className="text-sm text-muted">{t('profileNationality')}</dt><dd dir="auto" className="text-text">{profile.nationality || t('profileMissing')}</dd></div>
              <div><dt className="text-sm text-muted">{t('profileNativeLanguage')}</dt><dd dir="auto" className="text-text">{profile.native_language || t('profileMissing')}</dd></div>
              <div><dt className="text-sm text-muted">{t('profileRegistered')}</dt><dd className="text-text">{profile.created_at ? formatDate(profile.created_at) : t('profileMissing')}</dd></div>
            </dl>
          </Card>
          <Card title={t('profileLearning')} className="space-y-4">
            {placementError && <div className="space-y-2"><ErrorMessage>{t('validation:profileLearningFailed')}</ErrorMessage><button type="button" className="font-semibold text-primary underline" onClick={retry}>{t('retry')}</button></div>}
            <dl className="grid gap-4 sm:grid-cols-2">
              <div><dt className="text-sm text-muted">{t('currentLevel')}</dt><dd className="text-heading">{levelName}</dd></div>
              <div><dt className="text-sm text-muted">{t('profilePlacement')}</dt><dd className="text-heading">{completed === null ? t('profileMissing') : completed ? t('profileCompleted') : t('profileNotCompleted')}</dd></div>
              {placement?.attempt && <div><dt className="text-sm text-muted">{t('placementScore')}</dt><dd className="text-heading">{placement.attempt.score != null ? Number(placement.attempt.score) + '%' : t('profileMissing')}</dd></div>}
              {profile.status && <div><dt className="text-sm text-muted">{t('status')}</dt><dd><Badge tone={profile.status === 'active' ? 'success' : 'warning'}>{t(profile.status, profile.status)}</Badge></dd></div>}
            </dl>
            {completed !== null && <Link className="font-semibold text-primary underline" to={completed ? '/student/placement-test/result' : '/student/placement-test'}>{completed ? t('placementResultTitle') : t('placementStart')}</Link>}
          </Card>
          <Link className="inline-flex min-h-11 items-center rounded-sm bg-primary px-4 font-semibold text-on-primary" to="/student/settings">{t('profileSettings')}</Link>
        </>
      )}
    </div>
  )
}
