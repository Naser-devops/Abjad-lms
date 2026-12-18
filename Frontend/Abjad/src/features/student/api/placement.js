import api, { getCsrfCookie } from '../../../api/axios'

export async function getPlacementTest() {
  const response = await api.get('/api/student/placement')
  return response.data.data
}

export async function getPlacementResult() {
  const response = await api.get('/api/student/placement/result')
  return response.data.data
}

export async function submitPlacementTest(answers) {
  await getCsrfCookie()
  const response = await api.post('/api/student/placement/submit', { answers: answers })
  return response.data.data
}
