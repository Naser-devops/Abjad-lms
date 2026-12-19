import api from '../api/axios'

export default function getAvatarUrl(image) {
  if (typeof image !== 'string' || !image.trim()) return ''
  try {
    const path = image.trim()
    if (path.startsWith('//')) return ''
    const origin = new URL(api.getUri({ url: '/' }), window.location.origin).origin
    let url
    if (/^https?:\/\//i.test(path)) {
      url = new URL(path)
    } else {
      if (/^[a-z][a-z\d+.-]*:/i.test(path) || path.includes('\\')) return ''
      if (path.startsWith('/') || path.startsWith('storage/')) url = new URL(path, origin + '/')
      else url = new URL('/storage/' + path, origin)
    }
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : ''
  } catch {
    return ''
  }
}
