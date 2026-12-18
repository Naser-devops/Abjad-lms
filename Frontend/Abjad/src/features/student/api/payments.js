import api from '../../../api/axios'

export async function getPaymentHistory(page = 1, filters = {}) {
  const response = await api.get('/api/student/payments', {
    params: {
      page: page,
      per_page: 10,
      status: filters.status || undefined,
      payment_method: filters.payment_method || undefined,
      date_from: filters.date_from || undefined,
      date_to: filters.date_to || undefined,
      sort_by: 'created_at',
      sort_dir: 'desc',
    },
  })
  return response.data.data
}
