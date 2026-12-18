import axios from 'axios'

const configuredUrl = import.meta.env.VITE_API_URL
export const backendUrl = configuredUrl
  ? configuredUrl.replace(/\/api\/?$/, '').replace(/\/$/, '') || window.location.origin
  : import.meta.env.DEV ? 'http://localhost:8000' : window.location.origin

export const api = axios.create({
  baseURL: backendUrl,
  timeout: 10000,
  withCredentials: true,
  withXSRFToken: true,
  headers: { Accept: 'application/json' },
})
