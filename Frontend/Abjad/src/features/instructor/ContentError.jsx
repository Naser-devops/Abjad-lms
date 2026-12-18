import { useEffect } from 'react'
import { useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import Button from '../../components/common/Button'
import ErrorMessage from '../../components/feedback/ErrorMessage'
import { clearInstructor } from '../auth/instructor/instructorAuthSlice'
import { errorText } from './contentApi'

export default function ContentError({ error, onRetry }) {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  useEffect(() => {
    if (error?.status === 401) dispatch(clearInstructor())
  }, [error, dispatch])
  return <div className="grid justify-items-start gap-3">
    <ErrorMessage>{errorText(t, error)}</ErrorMessage>
    {onRetry && <Button variant="outline" onClick={onRetry}>{t('management:retry')}</Button>}
  </div>
}
