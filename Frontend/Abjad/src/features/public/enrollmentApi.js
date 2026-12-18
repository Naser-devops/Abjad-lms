import { api, getCsrfCookie } from '../../api/axios'

export async function getCourseEnrollment(courseId, signal) {
  const { data } = await api.get('/api/student/enrollments', {
    params: { course_id: courseId, per_page: 1 },
    signal,
  })
  return data.data.data[0] ?? null
}

export async function enrollInCourse(courseId) {
  await getCsrfCookie()
  const { data } = await api.post('/api/student/courses/' + courseId + '/enroll')
  return data.data
}
