import api, { getCsrfCookie } from '../../../api/axios'

export async function getCourseQuizzes(courseId, page, search) {
  const response = await api.get('/api/student/courses/' + courseId + '/quizzes', {
    params: { page: page, search: search || undefined },
  })
  return response.data.data
}

export async function getQuiz(courseId, quizId) {
  const response = await api.get('/api/student/courses/' + courseId + '/quizzes/' + quizId)
  return response.data.data
}

export async function startQuiz(courseId, quizId) {
  await getCsrfCookie()
  const response = await api.post('/api/student/courses/' + courseId + '/quizzes/' + quizId + '/start')
  return response.data.data
}

export async function submitQuiz(courseId, quizId, answers, attemptId) {
  await getCsrfCookie()
  const response = await api.post('/api/student/courses/' + courseId + '/quizzes/' + quizId + '/submit', { answers, attempt_id: attemptId ?? undefined })
  return response.data.data
}

export async function getQuizAttempts(courseId, quizId, page = 1) {
  const response = await api.get('/api/student/courses/' + courseId + '/quizzes/' + quizId + '/attempts', {
    params: { page: page },
  })
  return response.data.data
}

// List all enrollments so the course picker only contains the student's courses.
export async function getQuizEnrollments() {
  const enrollments = []
  let page = 1
  let lastPage = 1
  while (page <= lastPage) {
    const response = await api.get('/api/student/enrollments', { params: { page: page, per_page: 100 } })
    const data = response.data.data
    for (const enrollment of data.data) {
      if (enrollment.course) enrollments.push(enrollment)
    }
    lastPage = data.last_page
    page = page + 1
  }
  return enrollments
}
