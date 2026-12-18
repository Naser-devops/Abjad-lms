import { api } from '../../api/axios'

export function refreshCsrf() {
  return api.get('/sanctum/csrf-cookie')
}

export async function getProfile(role, signal) {
  const { data } = await api.get('/api/' + role + '/me', { signal })
  return data.data
}

export async function signIn(values) {
  await refreshCsrf()
  const { data } = await api.post('/api/login', values)
  const { role, account } = data.data
  return { role, account: role === 'instructor' ? await getProfile(role) : account }
}

export async function registerAccount(role, values) {
  await refreshCsrf()
  await api.post('/api/register/' + role, values)
}

export async function signOut(role) {
  await refreshCsrf()
  await api.post('/api/' + role + '/logout')
}
