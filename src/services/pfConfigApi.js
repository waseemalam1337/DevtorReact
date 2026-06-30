import { apiGet, apiPost } from './apiClient'

export function fetchPfConfig({ companyId } = {}) {
  const params = new URLSearchParams()
  if (companyId) params.set('companyId', companyId)
  const query = params.toString() ? `?${params.toString()}` : ''
  return apiGet(`/api/pf-config${query}`)
}

export function updatePfRate(body) {
  return apiPost('/api/pf-config', body)
}
