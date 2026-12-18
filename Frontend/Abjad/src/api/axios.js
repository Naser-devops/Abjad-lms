import axios from 'axios'

const configuredUrl = import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL
const defaultUrl = import.meta.env.DEV ? 'http://localhost:8000' : window.location.origin
export const backendUrl = new URL(configuredUrl || defaultUrl, window.location.origin)
  .href.replace(/\/api\/?$/, '').replace(/\/$/, '')

export const api = axios.create({
  baseURL: backendUrl,
  allowAbsoluteUrls: false,
  timeout: 10000,
  withCredentials: true,
  withXSRFToken: true,
  headers: { Accept: 'application/json' },
})

// Admin pages use /admin/* while other features already include /api.
api.interceptors.request.use(config => {
  if (config.url?.startsWith('/admin/')) {
    config.url = '/api' + config.url
  }
  return config
})

export function getCsrfCookie() {
  return api.get('/sanctum/csrf-cookie')
}

export default api
