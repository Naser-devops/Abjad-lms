import axios from 'axios'

const defaultApiUrl = import.meta.env.DEV ? 'http://localhost:8000/api' : '/api'
const apiUrl = import.meta.env.VITE_API_URL || defaultApiUrl
const publicApi = axios.create({
  baseURL: apiUrl,
  timeout: 10000,
  headers: { Accept: 'application/json' },
})

export async function getCourseDetails(courseId, signal) {
  const response = await publicApi.get('/courses/' + encodeURIComponent(courseId), { signal })
  return response.data.data
}

export async function getCourseSection(courseId, section, page, signal) {
  const response = await publicApi.get('/courses/' + encodeURIComponent(courseId) + '/' + section, {
    params: { page, per_page: 8 },
    signal,
  })
  return response.data
}

export function getCourseThumbnail(path) {
  if (!path) return null

  try {
    const api = new URL(apiUrl, window.location.origin)
    const storage = path.startsWith('storage/') || path.startsWith('/') ? '/' : '/storage/'
    const url = new URL(storage + path.replace(/^\//, ''), api.origin)
    const thumbnail = /^[a-z][a-z\d+.-]*:/i.test(path) ? new URL(path) : url
    return ['http:', 'https:'].includes(thumbnail.protocol) ? thumbnail.href : null
  } catch {
    return null
  }
}

export async function getPublicCourses() {
  const response = await publicApi.get('/courses', {
    params: { per_page: 24, sort_by: 'published_at', sort_dir: 'desc' },
  })
  return response.data.data.data
}

export async function getPublicCategories(signal) {
  const categories = await getCategoryCatalog(1, signal, 6)
  return categories.data
}

export async function getCategoryCatalog(page, signal, perPage = 9) {
  const response = await publicApi.get('/categories', {
    params: { page, per_page: perPage },
    signal,
  })
  return response.data.data
}

export async function getCourseCatalog(params, signal) {
  const response = await publicApi.get('/courses', { params, signal })
  return response.data.data
}

export async function getPublicPlans(page, signal) {
  const response = await publicApi.get('/plans', {
    params: { page, per_page: 6 },
    signal,
  })
  return response.data.data
}

export async function getPublicInstructors(page, signal, perPage = 9) {
  const response = await publicApi.get('/instructors', { params: { page, per_page: perPage }, signal })
  return response.data.data
}

export async function getPublicInstructor(id, page, signal) {
  const response = await publicApi.get('/instructors/' + encodeURIComponent(id), {
    params: { page, per_page: 9 },
    signal,
  })
  return response.data.data
}

export async function getCourseFilterOptions(path, signal) {
  const items = []
  let page = 1
  let lastPage

  do {
    const response = await publicApi.get(path, {
      params: { page, per_page: 100 },
      signal,
    })
    items.push(...response.data.data.data)
    lastPage = response.data.data.last_page
    page++
  } while (page <= lastPage)

  return items
}
