import { apiDelete, apiGet, apiPost, apiPut, apiPutForm } from './apiClient'

function normalizeRoleOption(raw) {
  return {
    code: raw.code ?? raw.Code ?? '',
    name: raw.name ?? raw.Name ?? '',
  }
}

export function fetchCompanySettings(companyId) {
  const query = companyId ? `?companyId=${companyId}` : ''
  return apiGet(`/api/company-settings${query}`).then((raw) => ({
    companyId: raw.companyId ?? raw.CompanyId,
    showCompanySelector: raw.showCompanySelector ?? raw.ShowCompanySelector ?? false,
    company: raw.company ?? raw.Company,
    stats: raw.stats ?? raw.Stats,
    users: raw.users ?? raw.Users ?? [],
    departments: raw.departments ?? raw.Departments ?? [],
    companies: (raw.companies ?? raw.Companies ?? []).map((c) => ({
      id: c.id ?? c.Id,
      name: c.name ?? c.Name ?? '',
    })),
    roles: (raw.roles ?? raw.Roles ?? []).map(normalizeRoleOption),
    roleLabels: (raw.roleLabels ?? raw.RoleLabels ?? []).map(normalizeRoleOption),
  }))
}

export function updateCompanyProfile(formData) {
  return apiPutForm('/api/company-settings', formData)
}

export function addCompanyUser(body) {
  return apiPost('/api/company-settings/users', body)
}

export function updateCompanyUser(id, body) {
  return apiPut(`/api/company-settings/users/${id}`, body)
}

export function toggleCompanyUserStatus(id, companyId) {
  const query = companyId ? `?companyId=${companyId}` : ''
  return apiPost(`/api/company-settings/users/${id}/toggle-status${query}`)
}

export function addCompanyDepartment(body) {
  return apiPost('/api/company-settings/departments', body)
}

export function deleteCompanyDepartment(id, companyId) {
  const query = companyId ? `?companyId=${companyId}` : ''
  return apiDelete(`/api/company-settings/departments/${id}${query}`)
}
