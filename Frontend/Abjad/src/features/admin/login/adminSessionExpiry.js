import api from '../../../api/axios'
import { rememberSessionRole, signedOut } from '../../auth/authSlice'

export function registerAdminSessionExpiry(store) {
    const sessions = new WeakMap()

    api.interceptors.request.use(config => {
        const session = store.getState().auth
        if (session.role === 'admin' && /^\/(api\/)?admin\//.test(config.url)) {
            sessions.set(config, session)
        }
        return config
    })

    api.interceptors.response.use(undefined, error => {
        const status = error.response?.status
        // Ignore errors from a request made before a different user signed in.
        if (sessions.get(error.config) === store.getState().auth && [401, 419].includes(status)) {
            rememberSessionRole(null)
            store.dispatch(signedOut('expired'))
        }
        return Promise.reject(error)
    })
}
