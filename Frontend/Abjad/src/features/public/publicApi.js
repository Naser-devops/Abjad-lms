import axios from 'axios'

const defaultApiUrl = import.meta.env.DEV ? 'http://localhost:8000/api' : '/api'
const publicApi = axios.create({
  baseURL: import.meta.env.VITE_API_URL || defaultApiUrl,
  timeout: 10000,
  headers: { Accept: 'application/json' },
})

export async function getPublicCourses() {
  const response = await publicApi.get('/courses', {
    params: { per_page: 24, sort_by: 'published_at', sort_dir: 'desc' },
  })
  return response.data.data.data
}

export async function getPublicCategories(signal) {
  const response = await publicApi.get('/categories', {
    params: { per_page: 6 },
    signal,
  })
  return response.data.data.data
}
