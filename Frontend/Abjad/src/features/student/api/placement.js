import api, { getCsrfCookie } from '../../../api/axios'

export async function getPlacementTest(variant = 'standard') {
  const response = await api.get('/api/student/placement', { params: { variant } })
  return response.data.data
}

export async function getPlacementResult() {
  const response = await api.get('/api/student/placement/result')
  return response.data.data
}

export async function submitPlacementTest(answers, variant = 'standard') {
  await getCsrfCookie()
  const response = await api.post('/api/student/placement/submit', { answers, variant })
  return response.data.data
}
