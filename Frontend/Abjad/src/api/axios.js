import axios from 'axios'

const defaultURL = import.meta.env.DEV ? 'http://localhost:8000' : '/'

const api = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL || defaultURL,
  allowAbsoluteUrls: false,
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    Accept: 'application/json',
  },
})

export function getCsrfCookie() {
  return api.get('/sanctum/csrf-cookie')
}

export default api