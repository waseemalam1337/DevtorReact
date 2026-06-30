import { apiDelete, apiGet, apiPost, apiPostForm, apiPutForm } from './apiClient'

function normalizeCompanyListItem(c) {
  return {
    id: c.id ?? c.Id,
    name: c.name ?? c.Name ?? '',
    industry: c.industry ?? c.Industry ?? null,
    logo: c.logo ?? c.Logo ?? null,
    employeeCount: c.employeeCount ?? c.EmployeeCount ?? 0,
    adminCount: c.adminCount ?? c.AdminCount ?? 0,
    departmentCount: c.departmentCount ?? c.DepartmentCount ?? 0,
  }
}

function normalizeCompanyDetail(raw) {
  if (!raw) return null
  const company = raw.company ?? raw.Company ?? {}
  const stats = raw.stats ?? raw.Stats ?? {}

  return {
    company: {
      id: company.id ?? company.Id,
      name: company.name ?? company.Name ?? '',
      address: company.address ?? company.Address ?? null,
      phone: company.phone ?? company.Phone ?? null,
      email: company.email ?? company.Email ?? null,
      website: company.website ?? company.Website ?? null,
      regNo: company.regNo ?? company.RegNo ?? null,
      ntn: company.ntn ?? company.Ntn ?? null,
      industry: company.industry ?? company.Industry ?? null,
      logo: company.logo ?? company.Logo ?? null,
    },
    stats: {
      activeEmployees: stats.activeEmployees ?? stats.ActiveEmployees ?? 0,
      presentToday: stats.presentToday ?? stats.PresentToday ?? 0,
      pendingLeaves: stats.pendingLeaves ?? stats.PendingLeaves ?? 0,
      payrollsThisMonth: stats.payrollsThisMonth ?? stats.PayrollsThisMonth ?? 0,
    },
    users: (raw.users ?? raw.Users ?? []).map((u) => ({
      id: u.id ?? u.Id,
      name: u.name ?? u.Name ?? '',
      email: u.email ?? u.Email ?? '',
      role: u.role ?? u.Role ?? null,
      designation: u.designation ?? u.Designation ?? null,
      departmentName: u.departmentName ?? u.DepartmentName ?? null,
      basicSalary: u.basicSalary ?? u.BasicSalary ?? 0,
      status: u.status ?? u.Status ?? null,
    })),
    departments: (raw.departments ?? raw.Departments ?? []).map((d) => ({
      id: d.id ?? d.Id,
      name: d.name ?? d.Name ?? '',
      description: d.description ?? d.Description ?? null,
      employeeCount: d.employeeCount ?? d.EmployeeCount ?? 0,
    })),
  }
}

export function fetchCompaniesAdmin() {
  return apiGet('/api/companies-admin').then((raw) => ({
    companies: (raw.companies ?? raw.Companies ?? []).map(normalizeCompanyListItem),
  }))
}

export function fetchCompanyDetail(companyId) {
  return apiGet(`/api/companies-admin/${companyId}`).then(normalizeCompanyDetail)
}

export function createCompany(formData) {
  return apiPostForm('/api/companies-admin', formData).then((raw) => ({
    message: raw.message ?? raw.Message,
    id: raw.id ?? raw.Id,
  }))
}

export function updateCompany(companyId, formData) {
  return apiPutForm(`/api/companies-admin/${companyId}`, formData).then((raw) => ({
    message: raw.message ?? raw.Message,
  }))
}

export function deleteCompany(companyId) {
  return apiDelete(`/api/companies-admin/${companyId}`).then((raw) => ({
    message: raw.message ?? raw.Message,
  }))
}

export function quickAddDepartment(payload) {
  return apiPost('/api/companies-admin/departments', payload).then((raw) => ({
    message: raw.message ?? raw.Message,
    id: raw.id ?? raw.Id,
  }))
}
