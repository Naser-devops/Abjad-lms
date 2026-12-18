import api from '../api/axios'

export default function getImageUrl(value) {
  if (!value) return null
  try {
    if (/^https?:\/\//i.test(value)) return new URL(value).href
    if (/^[a-z]+:|^\/\//i.test(value)) return null
    const base = new URL(api.defaults.baseURL || window.location.origin, window.location.origin)
    const path = value.startsWith('/') ? value : value.startsWith('storage/') ? '/' + value : '/storage/' + value
    return new URL(path, base.origin).href
  } catch {
    return null
  }
}
