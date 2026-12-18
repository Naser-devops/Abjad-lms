import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { getProfile } from '../authApi'
import { readSessionRole, rememberSessionRole, sessionCheckFailed, signedIn, signedOut } from '../authSlice'

export default function SessionLoader() {
  const dispatch = useDispatch()
  const status = useSelector(state => state.auth.status)

  useEffect(() => {
    if (status !== 'checking') return
    const role = readSessionRole()
    if (!role) {
      dispatch(signedOut())
      return
    }

    const controller = new AbortController()
    getProfile(role, controller.signal).then(account => {
      if (!controller.signal.aborted) dispatch(signedIn({ account, role }))
    }).catch(error => {
      if (controller.signal.aborted) return
      const code = error.response?.status
      if (code === 401 || code === 403) {
        rememberSessionRole(null)
        dispatch(signedOut(code === 401 ? 'expired' : 'denied'))
      } else {
        dispatch(sessionCheckFailed())
      }
    })

    return () => controller.abort()
  }, [dispatch, status])

  return null
}
