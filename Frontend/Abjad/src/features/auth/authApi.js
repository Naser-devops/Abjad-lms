import { api, getCsrfCookie } from '../../api/axios'

export async function getProfile(role, signal) {
  const { data } = await api.get('/api/' + role + '/me', { signal })
  return data.data
}

export async function signIn(values) {
  await getCsrfCookie()
  const { data } = await api.post('/api/login', values)
  const { role, account } = data.data
  return { role, account: role === 'instructor' ? await getProfile(role) : account }
}

export async function registerAccount(role, values) {
  await getCsrfCookie()
  await api.post('/api/register/' + role, values)
}

export async function signOut(role) {
  await getCsrfCookie()
  await api.post('/api/' + role + '/logout')
}
