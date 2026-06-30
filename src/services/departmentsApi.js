import { apiDelete, apiGet, apiPost, apiPut } from './apiClient'

export function normalizeDepartmentsResponse(raw) {
  if (!raw) return null

  return {
    departments: (raw.departments ?? raw.Departments ?? []).map((d) => ({
      id: d.id ?? d.Id,
      companyId: d.companyId ?? d.CompanyId,
      name: d.name ?? d.Name ?? '',
      description: d.description ?? d.Description ?? '',
      companyName: d.companyName ?? d.CompanyName ?? null,
      employeeCount: d.employeeCount ?? d.EmployeeCount ?? 0,
    })),
    companies: (raw.companies ?? raw.Companies ?? []).map((c) => ({
      id: c.id ?? c.Id,
      name: c.name ?? c.Name ?? '',
    })),
    canManage: raw.canManage ?? raw.CanManage ?? false,
    showCompany: raw.showCompany ?? raw.ShowCompany ?? false,
  }
}

export function fetchDepartments() {
  return apiGet('/api/departments').then(normalizeDepartmentsResponse)
}

export function createDepartment(payload) {
  return apiPost('/api/departments', payload).then((raw) => ({
    message: raw.message ?? raw.Message,
    id: raw.id ?? raw.Id,
  }))
}

export function updateDepartment(id, payload) {
  return apiPut(`/api/departments/${id}`, payload).then((raw) => ({
    message: raw.message ?? raw.Message,
    id: raw.id ?? raw.Id,
  }))
}

export function deleteDepartment(id) {
  return apiDelete(`/api/departments/${id}`).then((raw) => ({
    message: raw.message ?? raw.Message,
  }))
}
