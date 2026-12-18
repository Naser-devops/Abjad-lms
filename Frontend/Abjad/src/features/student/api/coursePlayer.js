import api, { getCsrfCookie } from '../../../api/axios'

export async function getEnrollment(enrollmentId, signal) {
  const response = await api.get('/api/student/enrollments/' + enrollmentId, {
    signal: signal,
  })

  return response.data.data
}

export async function getCourseLessons(courseId, signal) {
  let lessons = []
  let page = 1
  let lastPage = 1

  // Laravel splits long courses into pages. Keep the instructor's lesson order.
  while (page <= lastPage) {
    const response = await api.get('/api/courses/' + courseId + '/lessons', {
      signal: signal,
      params: {
        page: page,
        per_page: 100,
        sort_by: 'sort_order',
        sort_dir: 'asc',
      },
    })

    const result = response.data.data
    lessons = lessons.concat(result.data)
    lastPage = result.last_page
    page = page + 1
  }

  return lessons
}

// The lesson list has no video URL. Ask Laravel for the selected lesson only.
export async function getLesson(courseId, lessonId, signal) {
  const url = '/api/courses/' + courseId + '/lessons/' + lessonId
  const response = await api.get(url, { signal: signal })

  return response.data.data
}

export async function completeLesson(enrollmentId, lessonId) {
  await getCsrfCookie()

  const url = '/api/student/enrollments/' + enrollmentId + '/lessons/' + lessonId + '/complete'
  const response = await api.post(url)

  if (!response.data.success || !response.data.data) {
    throw new Error('Lesson completion was not confirmed.')
  }

  return response.data.data
}
