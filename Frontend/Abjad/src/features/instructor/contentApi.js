import api from '../../api/axios'

// Fetch every page for option lists; management screens retain server pagination.
export async function getAllOptions(url, params = {}, signal) {
  const items = []
  let page = 1
  let lastPage
  do {
    const response = await api.get(url, { params: { ...params, page, per_page: 100 }, signal })
    const result = response.data.data
    items.push(...result.data)
    lastPage = result.last_page
    page++
  } while (page <= lastPage)
  return items
}

export function queryParams(filters) {
  return Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== ''))
}

export function apiError(error) {
  return {
    status: error.response?.status ?? 0,
    fields: error.response?.data?.errors ?? {},
    invalidResponse: !!error.invalidResponse,
    uncertainWrite: !!error.uncertainWrite,
    cancelled: !!error.cancelled,
  }
}

export function errorText(t, error, conflict = 'conflict') {
  if (error?.invalidResponse) return t('management:invalidResponse')
  const key = { 401: 'auth', 403: 'forbidden', 404: 'notFound', 409: conflict,
    419: 'session', 422: 'validation', 429: 'rateLimit', 500: 'server' }[error?.status]
  return t('management:' + (key || 'network'))
}

// Laravel sends errors keyed by field. Use localized messages for known inputs.
export function applyFieldErrors(error, setError, t, keys) {
  for (const [field, messages] of Object.entries(error?.fields ?? {})) {
    if (!keys.includes(field)) continue
    const unique = field === 'name' && messages.some(message => /already been taken|unique/i.test(message))
    setError(field, { type: 'server', message: t(unique ? 'duplicateName' : 'invalid_' + field, { defaultValue: t('common:ux.invalid_' + field) }) })
  }
}

export async function writeContent(method, url, data, isCurrent = () => true) {
  await api.get('/sanctum/csrf-cookie')
  if (!isCurrent()) throw { cancelled: true }
  let response
  try {
    response = await api.request({ method, url, data })
  } catch (error) {
    if (!error.response || error.response.status >= 500) error.uncertainWrite = true
    throw error
  }
  if (response.status === 204) return null
  if (response.data?.success !== true || !response.data?.data) {
    throw { invalidResponse: true }
  }
  return response.data.data
}
