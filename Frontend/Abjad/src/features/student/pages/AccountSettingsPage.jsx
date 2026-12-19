import { useEffect, useRef, useState } from 'react'
import { useDispatch } from 'react-redux'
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
import { signedIn } from '../../auth/authSlice'
import Avatar from '../../../components/common/Avatar'
import getAvatarUrl from '../../../utils/getAvatarUrl'

export default function AccountSettingsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const fileInput = useRef(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [nationality, setNationality] = useState('')
  const [nativeLanguage, setNativeLanguage] = useState('')
  const [image, setImage] = useState('')
  const [imageFile, setImageFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [invalidImage, setInvalidImage] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errorKey, setErrorKey] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [reload, setReload] = useState(0)

  useEffect(() => {
    return () => { if (preview) URL.revokeObjectURL(preview) }
  }, [preview])

  function selectImage(event) {
    const file = event.target.files?.[0]
    setImageFile(null)
    setPreview('')
    setInvalidImage(false)
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 3 * 1024 * 1024) {
      setInvalidImage(true)
      event.target.value = ''
      return
    }
    setImageFile(file)
    setPreview(URL.createObjectURL(file))
  }

  function changeImagePath(event) {
    setImage(event.target.value)
    setImageFile(null)
    setPreview('')
    setInvalidImage(false)
    if (fileInput.current) fileInput.current.value = ''
  }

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
    if (saving || invalidImage) return
    setErrorKey('')
    setFieldErrors({})
    if (!name.trim()) {
      setFieldErrors({ name: t('validation:required') })
      return
    }

    setSaving(true)
    try {
      const fields = {
        name: name.trim(),
        phone: phone.trim() || null,
        nationality: nationality.trim() || null,
        native_language: nativeLanguage.trim() || null,
        image: image.trim() || null,
      }
      let payload = fields
      if (imageFile) {
        payload = new FormData()
        for (const [key, value] of Object.entries(fields)) {
          if (key !== 'image') payload.append(key, value || '')
        }
        payload.append('image', imageFile)
      }
      const account = await updateStudentProfile(payload)
      dispatch(signedIn({ role: 'student', account }))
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
              <Input label={t('profileImagePath')} hint={t('profileImagePathHint')} value={image} onChange={changeImagePath} maxLength={255} disabled={saving} />
              <Input ref={fileInput} label={t('profileImage')} type="file" accept="image/jpeg,image/png,image/webp"
                hint={t('profileImageHint')} onChange={selectImage} disabled={saving}
                error={invalidImage ? t('profileImageInvalid') : fieldErrors.image} />
            </div>
            {(preview || getAvatarUrl(image)) && <Avatar size={64} name={t('profileImagePreview')} src={preview || getAvatarUrl(image)} />}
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
