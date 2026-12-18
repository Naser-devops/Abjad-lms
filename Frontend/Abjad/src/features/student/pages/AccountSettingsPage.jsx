import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import Button from '../../../components/common/Button'
import Card from '../../../components/common/Card'
import PageHeader from '../../../components/common/PageHeader'
import Input from '../../../components/forms/Input'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import Loader from '../../../components/feedback/Loader'
import { getStudentProfile, updateStudentProfile } from '../api/profile'

export default function AccountSettingsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [nationality, setNationality] = useState('')
  const [nativeLanguage, setNativeLanguage] = useState('')
  const [image, setImage] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errorKey, setErrorKey] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let active = true
    async function loadProfile() {
      try {
        const data = await getStudentProfile()
        if (!active) return
        setName(data.name || '')
        setEmail(data.email || '')
        setPhone(data.phone || '')
        setNationality(data.nationality || '')
        setNativeLanguage(data.native_language || '')
        setImage(data.image || '')
        setLoaded(true)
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
    setReload(reload + 1)
  }

  async function saveProfile(event) {
    event.preventDefault()
    if (saving) return
    setErrorKey('')
    setFieldErrors({})
    if (!name.trim()) {
      setFieldErrors({ name: t('validation:required') })
      return
    }

    setSaving(true)
    try {
      // Send only the fields accepted by the profile update endpoint.
      await updateStudentProfile({
        name: name.trim(),
        phone: phone.trim() || null,
        nationality: nationality.trim() || null,
        native_language: nativeLanguage.trim() || null,
        image: image.trim() || null,
      })
      toast.success(t('profileSaved'))
      navigate('/student/profile')
    } catch (error) {
      const status = error.response?.status
      if (status === 422) {
        const errors = error.response.data?.errors || {}
        const messages = {}
        if (errors.name) messages.name = t('validation:profileFieldInvalid')
        if (errors.phone) messages.phone = t('validation:profileFieldInvalid')
        if (errors.nationality) messages.nationality = t('validation:profileFieldInvalid')
        if (errors.native_language) messages.native_language = t('validation:profileFieldInvalid')
        if (errors.image) messages.image = t('validation:profileFieldInvalid')
        setFieldErrors(messages)
        setErrorKey('validation:profileInvalid')
      } else if (status === 401 || status === 419) setErrorKey('validation:profileSignIn')
      else if (status === 403) setErrorKey('validation:profileAccess')
      else if (!error.response) setErrorKey('validation:profileSaveUnknown')
      else setErrorKey('validation:profileSaveFailed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t('profileSettings')} />
      {loading && <Loader />}
      {!loading && errorKey && <ErrorMessage>{t(errorKey)}</ErrorMessage>}
      {!loading && !loaded && <Button variant="outline" onClick={retry}>{t('retry')}</Button>}
      {!loading && loaded && (
        <Card className="max-w-3xl">
          <form onSubmit={saveProfile} className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <Input label={t('name')} value={name} onChange={event => setName(event.target.value)} required maxLength={100} error={fieldErrors.name} disabled={saving} />
              <Input label={t('profileEmail')} type="email" value={email} readOnly />
              <Input label={t('profilePhone')} type="tel" value={phone} onChange={event => setPhone(event.target.value)} maxLength={30} error={fieldErrors.phone} disabled={saving} />
              <Input label={t('profileNationality')} value={nationality} onChange={event => setNationality(event.target.value)} maxLength={100} error={fieldErrors.nationality} disabled={saving} />
              <Input label={t('profileNativeLanguage')} value={nativeLanguage} onChange={event => setNativeLanguage(event.target.value)} maxLength={100} error={fieldErrors.native_language} disabled={saving} />
              <Input label={t('profileImage')} hint={t('profileImageHint')} value={image} onChange={event => setImage(event.target.value)} maxLength={255} error={fieldErrors.image} disabled={saving} />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" loading={saving}>{t('profileSave')}</Button>
              <Link className="font-semibold text-primary underline" to="/student/profile">{t('cancel')}</Link>
            </div>
          </form>
        </Card>
      )}
    </div>
  )
}
