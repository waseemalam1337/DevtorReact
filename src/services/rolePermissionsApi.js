import { apiGet, apiPost, apiPut } from './apiClient'

export function fetchRolePermissions({ companyId, role } = {}) {
  const params = new URLSearchParams()
  if (companyId) params.set('companyId', companyId)
  if (role) params.set('role', role)
  const query = params.toString() ? `?${params.toString()}` : ''
  return apiGet(`/api/role-permissions${query}`)
}

export function saveRolePermissions(body) {
  return apiPut('/api/role-permissions', body)
}

export function resetRolePermissions({ companyId, role }) {
  const params = new URLSearchParams({ role })
  if (companyId) params.set('companyId', companyId)
  return apiPost(`/api/role-permissions/reset?${params.toString()}`)
}
