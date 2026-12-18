import { api } from '../../api/axios'
import { rememberSessionRole, signedOut } from './authSlice'

export function registerStudentSessionExpiry(store) {
  const requestSessions = new WeakMap()

  api.interceptors.request.use(config => {
    const path = config.url?.split('?')[0] ?? ''
    const isStudentEndpoint = path.startsWith('/api/student/')
    const isLessonEndpoint = /^\/api\/courses\/[^/]+\/lessons\/[^/]+\/?$/.test(path)
    const session = store.getState().auth
    if (session.status === 'authenticated' && session.role === 'student' && (isStudentEndpoint || isLessonEndpoint)) {
      requestSessions.set(config, session)
    }
    return config
  })

  api.interceptors.response.use(undefined, error => {
    const requestSession = requestSessions.get(error.config)

    // A response from an earlier session must not sign out a newly logged-in user.
    if (error.response?.status === 401 && requestSession === store.getState().auth) {
      rememberSessionRole(null)
      store.dispatch(signedOut('expired'))
    }

    return Promise.reject(error)
  })
}
