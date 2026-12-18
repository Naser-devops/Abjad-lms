import { api, backendUrl, getCsrfCookie } from '../../../api/axios'

export async function getPlacementResult(signal) {
  const { data } = await api.get('/api/student/placement/result', { signal })
  return data.data
}

export async function getPlacementQuiz(signal) {
  const { data } = await api.get('/api/student/placement', { signal })
  return data.data
}

export async function submitPlacement(answers) {
  await getCsrfCookie()
  const { data } = await api.post('/api/student/placement/submit', { answers })
  return data.data
}

export function placementMediaUrl(path) {
  if (!path) return null
  try {
    const url = new URL(path, backendUrl + '/')
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null
  } catch {
    return null
  }
}
