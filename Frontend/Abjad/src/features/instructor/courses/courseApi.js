import api from '../../../api/axios'
import { getAllOptions, queryParams, writeContent } from '../contentApi'

const url = '/api/instructor/courses'

export async function getCourses(filters, signal) {
  const response = await api.get(url, { params: queryParams(filters), signal })
  return response.data.data
}

export async function getCourse(id, signal) {
  const response = await api.get(url + '/' + id, { signal })
  return response.data.data
}

export async function getCourseOptions(signal) {
  const [categories, levels, activeCategories] = await Promise.all([
    getAllOptions('/api/instructor/categories', {}, signal),
    getAllOptions('/api/levels', {}, signal),
    getAllOptions('/api/categories', {}, signal),
  ])
  return { categories, levels, activeCategories }
}

export function saveCourse({ id, data, operation }, isCurrent) {
  if (operation === 'delete') return writeContent('delete', url + '/' + id, undefined, isCurrent)
  if (operation === 'publish' || operation === 'archive') {
    return writeContent('patch', url + '/' + id + '/' + operation, undefined, isCurrent)
  }

  const form = new FormData()
  for (const [key, value] of Object.entries(data)) form.append(key, value)
  // PHP receives uploaded files via POST; Laravel handles the method override.
  if (id) form.append('_method', 'PATCH')
  return writeContent('post', id ? url + '/' + id : url, form, isCurrent)
}
