import api from '../../../api/axios'

export async function getPlans(page = 1, billingCycle = '') {
  const response = await api.get('/api/plans', {
    params: { page: page, per_page: 10, billing_cycle: billingCycle || undefined },
  })
  return { ...response.data.data, billingMode: response.data.billing_mode }
}

export async function getSubscriptions(status, page = 1) {
  const response = await api.get('/api/student/subscriptions', {
    params: { status: status, page: page, per_page: 10, sort_by: 'starts_at', sort_dir: 'desc' },
  })
  return response.data.data
}

// Match the date and status rules used by the student enrollment controller.
export async function getCurrentSubscription() {
  const now = Date.now()
  let current = null
  for (const status of ['active', 'trialing']) {
    let page = 1
    let lastPage = 1
    let found = false
    while (page <= lastPage && !found) {
      const data = await getSubscriptions(status, page)
      for (const subscription of data.data) {
        const start = Date.parse(subscription.starts_at)
        const end = Date.parse(subscription.ends_at)
        if (!(start <= now && now < end)) continue
        if (status === 'trialing') {
          if (subscription.trial_starts_at && Date.parse(subscription.trial_starts_at) > now) continue
          if (subscription.trial_ends_at && Date.parse(subscription.trial_ends_at) <= now) continue
        }
        if (!current || start > Date.parse(current.starts_at)) current = subscription
        found = true
        break
      }
      lastPage = data.last_page
      page = page + 1
    }
  }
  return current
}
