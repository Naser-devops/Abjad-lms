import api, { getCsrfCookie } from '../../../api/axios'

export async function getStudentProfile() {
  const response = await api.get('/api/student/me')
  return response.data.data
}

export async function updateStudentProfile(data) {
  await getCsrfCookie()
  // PHP parses multipart uploads on POST. Laravel then applies the PATCH method.
  let response
  if (data instanceof FormData) {
    data.append('_method', 'PATCH')
    response = await api.post('/api/student/me', data)
  } else {
    response = await api.patch('/api/student/me', data)
  }
  return response.data.data
}
