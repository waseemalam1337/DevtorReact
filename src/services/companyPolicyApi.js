import { apiGet, apiPut } from './apiClient'

export function fetchCompanyPolicy() {
  return apiGet('/api/company-policy')
}

export function saveCompanyPolicy(body) {
  return apiPut('/api/company-policy', body)
}
