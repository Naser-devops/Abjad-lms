import api, { getCsrfCookie } from '../../../api/axios'

export async function getStudentProfile() {
  const response = await api.get('/api/student/me')
  return response.data.data
}

export async function updateStudentProfile(data) {
  await getCsrfCookie()
  const response = await api.patch('/api/student/me', data)
  return response.data.data
}
