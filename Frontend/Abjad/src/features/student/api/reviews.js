import api, { getCsrfCookie } from '../../../api/axios'

export async function getCourseReviews(courseId, page = 1, perPage = 10) {
  const response = await api.get('/api/courses/' + courseId + '/reviews', {
    params: { page: page, per_page: perPage },
  })
  // Ratings are alongside the paginator, not inside it.
  return { reviews: response.data.data, ratings: response.data.ratings }
}

export async function getReviewCourse(courseId) {
  const response = await api.get('/api/courses/' + courseId)
  return response.data.data
}

export async function createReview(courseId, data) {
  await getCsrfCookie()
  const response = await api.post('/api/student/courses/' + courseId + '/reviews', data)
  return response.data.data
}

export async function updateReview(reviewId, data) {
  await getCsrfCookie()
  const response = await api.patch('/api/student/reviews/' + reviewId, data)
  return response.data.data
}

export async function deleteReview(reviewId) {
  await getCsrfCookie()
  await api.delete('/api/student/reviews/' + reviewId)
}
