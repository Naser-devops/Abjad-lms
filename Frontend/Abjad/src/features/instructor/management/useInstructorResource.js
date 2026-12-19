import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import { fetchResource, writeResource, leaveResource } from './managementSlice'
import { clearInstructor } from '../../auth/instructor/instructorAuthSlice'
import { errorText } from '../contentApi'

// Each resource has its own request ID, pagination and mutation state.
export default function useInstructorResource(key, url, params = {}, mode = '') {
  const dispatch = useDispatch()
  const { t } = useTranslation('instructorManagement')
  const [version, setVersion] = useState(0)
  const owner = useSelector(state => state.instructorAuth.instructor)
  const scope = JSON.stringify({ url, params, mode })
  const entry = useSelector(state => state.instructorManagement.resources[key])
  const busy = useSelector(state => state.instructorManagement.mutations[key]?.status === 'loading')
  useEffect(() => {
    if (!owner?.id || !url) return
    const request = dispatch(fetchResource({ key, scope, ...JSON.parse(scope) }))
    return () => { request.abort(); dispatch(leaveResource({ key, scope })) }
  }, [dispatch, key, scope, version, owner, url])
  function reload() { setVersion(value => value + 1) }
  async function mutate(method, path, data, refresh = true, message = 'saved') {
    try {
      const result = await dispatch(writeResource({ key, method, url: path, data })).unwrap()
      toast.success(t(message))
      if (refresh) reload()
      return result
    } catch (error) {
      if (error.status === 401) dispatch(clearInstructor())
      if (!error.cancelled && error.name !== 'ConditionError') toast.error(errorText(t, error))
      throw error
    }
  }
  const current = entry?.scope === scope
  return { data: current ? entry.data : null, error: current ? entry.error : null,
    loading: !!url && (!current || ['idle', 'loading'].includes(entry.status)), busy, reload, mutate }
}
