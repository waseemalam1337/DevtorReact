import { apiDelete, apiGet, apiPost, apiPut } from './apiClient'

function normalizeUser(u) {
  return {
    id: u.id ?? u.Id,
    name: u.name ?? u.Name ?? '',
    email: u.email ?? u.Email ?? '',
    role: u.role ?? u.Role ?? null,
    designation: u.designation ?? u.Designation ?? null,
    phone: u.phone ?? u.Phone ?? null,
    cnic: u.cnic ?? u.Cnic ?? null,
    companyId: u.companyId ?? u.CompanyId ?? null,
    companyName: u.companyName ?? u.CompanyName ?? null,
    departmentId: u.departmentId ?? u.DepartmentId ?? null,
    departmentName: u.departmentName ?? u.DepartmentName ?? null,
    basicSalary: u.basicSalary ?? u.BasicSalary ?? 0,
    houseRentAllowance: u.houseRentAllowance ?? u.HouseRentAllowance ?? 0,
    medicalAllowance: u.medicalAllowance ?? u.MedicalAllowance ?? 0,
    transportAllowance: u.transportAllowance ?? u.TransportAllowance ?? 0,
    otherAllowance: u.otherAllowance ?? u.OtherAllowance ?? 0,
    dateOfJoining: u.dateOfJoining ?? u.DateOfJoining ?? null,
    status: u.status ?? u.Status ?? null,
  }
}

export function fetchManagedUsers(filters = {}) {
  const params = new URLSearchParams()
  if (filters.search) params.set('search', filters.search)
  if (filters.companyId) params.set('companyId', String(filters.companyId))
  if (filters.role) params.set('role', filters.role)
  if (filters.status) params.set('status', filters.status)

  const query = params.toString()
  const path = query ? `/api/user-management?${query}` : '/api/user-management'

  return apiGet(path).then((raw) => {
    const stats = raw.stats ?? raw.Stats ?? {}
    return {
      users: (raw.users ?? raw.Users ?? []).map(normalizeUser),
      stats: {
        total: stats.total ?? stats.Total ?? 0,
        active: stats.active ?? stats.Active ?? 0,
        adminsAndHr: stats.adminsAndHr ?? stats.AdminsAndHr ?? 0,
        employees: stats.employees ?? stats.Employees ?? 0,
      },
    }
  })
}

export function fetchUserManagementFormData(companyId) {
  const path = companyId
    ? `/api/user-management/form-data?companyId=${companyId}`
    : '/api/user-management/form-data'

  return apiGet(path).then((raw) => ({
    companies: (raw.companies ?? raw.Companies ?? []).map((c) => ({
      id: c.id ?? c.Id,
      name: c.name ?? c.Name ?? '',
    })),
    departments: (raw.departments ?? raw.Departments ?? []).map((d) => ({
      id: d.id ?? d.Id,
      companyId: d.companyId ?? d.CompanyId,
      name: d.name ?? d.Name ?? '',
    })),
    roles: (raw.roles ?? raw.Roles ?? []).map((r) => ({
      code: r.code ?? r.Code ?? '',
      name: r.name ?? r.Name ?? '',
    })),
  }))
}

export function createManagedUser(payload) {
  return apiPost('/api/user-management', payload).then((raw) => ({
    message: raw.message ?? raw.Message,
    id: raw.id ?? raw.Id,
  }))
}

export function updateManagedUser(id, payload) {
  return apiPut(`/api/user-management/${id}`, payload).then((raw) => ({
    message: raw.message ?? raw.Message,
  }))
}

export function deleteManagedUser(id) {
  return apiDelete(`/api/user-management/${id}`).then((raw) => ({
    message: raw.message ?? raw.Message,
  }))
}

export function toggleManagedUserStatus(id) {
  return apiPost(`/api/user-management/${id}/toggle-status`).then((raw) => ({
    message: raw.message ?? raw.Message,
  }))
}
