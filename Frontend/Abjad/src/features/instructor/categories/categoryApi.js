import api from '../../../api/axios'
import { queryParams, writeContent } from '../contentApi'

const url = '/api/instructor/categories'
export async function getCategories(filters, signal) {
  const response = await api.get(url, { params: queryParams(filters), signal })
  return response.data.data
}

export async function getCategory(id, signal) {
  const response = await api.get(url + '/' + id, { signal })
  return response.data.data
}

export function saveCategory({ id, data, operation }, isCurrent) {
  if (operation === 'delete') return writeContent('delete', url + '/' + id, undefined, isCurrent)
  return writeContent(id ? 'patch' : 'post', id ? url + '/' + id : url, data, isCurrent)
}
