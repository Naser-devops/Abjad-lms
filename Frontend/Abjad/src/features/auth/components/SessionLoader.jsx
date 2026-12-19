import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { getProfile } from '../authApi'
import { readSessionRole, rememberSessionRole, sessionCheckFailed, signedIn, signedOut } from '../authSlice'
import { courseReturnPath } from '../courseReturnPath'

export default function SessionLoader() {
  const dispatch = useDispatch()
  const status = useSelector(state => state.auth.status)
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [query] = useSearchParams()
  const googleSignedIn = pathname === '/login' && query.get('google') === 'signed-in'
  const course = courseReturnPath(query.get('course'))

  useEffect(() => {
    if (status !== 'checking') return
    const role = googleSignedIn ? 'student' : readSessionRole()
    if (!role) {
      dispatch(signedOut())
      return
    }

    const controller = new AbortController()
    getProfile(role, controller.signal).then(account => {
      if (controller.signal.aborted) return
      if (googleSignedIn) rememberSessionRole(role)
      dispatch(signedIn({ account, role }))
    }).catch(error => {
      if (controller.signal.aborted) return
      const code = error.response?.status
      if (googleSignedIn && (code === 401 || code === 403)) {
        navigate('/login?google=failed', { replace: true, state: { from: course } })
        dispatch(signedOut())
      } else if (code === 401 || code === 403) {
        rememberSessionRole(null)
        dispatch(signedOut(code === 401 ? 'expired' : 'denied'))
        if (code === 401 && role === 'student' && pathname !== '/session-expired') {
          navigate('/session-expired', { replace: true, state: { from: pathname, role } })
        }
      } else {
        dispatch(sessionCheckFailed())
      }
    })

    return () => controller.abort()
  }, [course, dispatch, googleSignedIn, navigate, pathname, status])

  return null
}
