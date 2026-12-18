import api, { getCsrfCookie } from '../../../api/axios'

export async function getEnrolledCourseIds() {
  const courseIds = []
  let page = 1
  let lastPage = 1

  // Include both active and completed enrollments, even on later pages.
  while (page <= lastPage) {
    const response = await api.get('/api/student/enrollments', {
      params: { page: page, per_page: 100 },
    })

    const result = response.data.data

    for (const enrollment of result.data) {
      courseIds.push(Number(enrollment.course_id))
    }

    lastPage = result.last_page
    page = page + 1
  }

  return courseIds
}

export async function enrollInCourse(courseId) {
  await getCsrfCookie()
  await api.post('/api/student/courses/' + courseId + '/enroll')
}
