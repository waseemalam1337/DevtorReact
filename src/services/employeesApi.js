import { apiGet, apiPost, apiPut } from './apiClient'

function normalizeDepartment(raw) {
  return {
    id: raw.id ?? raw.Id,
    name: raw.name ?? raw.Name ?? '',
  }
}

function normalizeManager(raw) {
  return {
    id: raw.id ?? raw.Id,
    name: raw.name ?? raw.Name ?? '',
    employeeCode: raw.employeeCode ?? raw.EmployeeCode ?? null,
    designation: raw.designation ?? raw.Designation ?? null,
  }
}

function normalizeEmployee(raw) {
  return {
    id: raw.id ?? raw.Id,
    name: raw.name ?? raw.Name ?? '',
    email: raw.email ?? raw.Email ?? '',
    employeeId: raw.employeeId ?? raw.EmployeeId ?? null,
    companyName: raw.companyName ?? raw.CompanyName ?? null,
    departmentName: raw.departmentName ?? raw.DepartmentName ?? null,
    reportsToName: raw.reportsToName ?? raw.ReportsToName ?? null,
    role: raw.role ?? raw.Role ?? null,
    designation: raw.designation ?? raw.Designation ?? null,
    dateOfJoining: raw.dateOfJoining ?? raw.DateOfJoining ?? null,
    status: raw.status ?? raw.Status ?? null,
    terminationDate: raw.terminationDate ?? raw.TerminationDate ?? null,
    terminationReason: raw.terminationReason ?? raw.TerminationReason ?? null,
  }
}

export function normalizeEmployeesResponse(raw) {
  return {
    totalCount: raw.totalCount ?? raw.TotalCount ?? 0,
    page: raw.page ?? raw.Page ?? 1,
    pageSize: raw.pageSize ?? raw.PageSize ?? 10,
    totalPages: raw.totalPages ?? raw.TotalPages ?? 0,
    items: (raw.items ?? raw.Items ?? []).map(normalizeEmployee),
    departments: (raw.departments ?? raw.Departments ?? []).map(normalizeDepartment),
  }
}

function normalizeEmployeeDetail(raw) {
  return {
    id: raw.id ?? raw.Id,
    name: raw.name ?? raw.Name ?? '',
    email: raw.email ?? raw.Email ?? '',
    employeeId: raw.employeeId ?? raw.EmployeeId ?? null,
    departmentId: raw.departmentId ?? raw.DepartmentId ?? null,
    reportsToId: raw.reportsToId ?? raw.ReportsToId ?? null,
    reportsToName: raw.reportsToName ?? raw.ReportsToName ?? null,
    role: raw.role ?? raw.Role ?? null,
    phone: raw.phone ?? raw.Phone ?? null,
    cnic: raw.cnic ?? raw.Cnic ?? null,
    designation: raw.designation ?? raw.Designation ?? null,
    dateOfBirth: raw.dateOfBirth ?? raw.DateOfBirth ?? null,
    dateOfJoining: raw.dateOfJoining ?? raw.DateOfJoining ?? null,
    attendanceMandatory: raw.attendanceMandatory ?? raw.AttendanceMandatory ?? true,
    basicSalary: raw.basicSalary ?? raw.BasicSalary ?? 0,
    houseRentAllowance: raw.houseRentAllowance ?? raw.HouseRentAllowance ?? 0,
    medicalAllowance: raw.medicalAllowance ?? raw.MedicalAllowance ?? 0,
    transportAllowance: raw.transportAllowance ?? raw.TransportAllowance ?? 0,
    otherAllowance: raw.otherAllowance ?? raw.OtherAllowance ?? 0,
    annualLeaveQuota: raw.annualLeaveQuota ?? raw.AnnualLeaveQuota ?? 21,
    sickLeaveQuota: raw.sickLeaveQuota ?? raw.SickLeaveQuota ?? 10,
    bankName: raw.bankName ?? raw.BankName ?? null,
    bankAccountNo: raw.bankAccountNo ?? raw.BankAccountNo ?? null,
    bankIban: raw.bankIban ?? raw.BankIban ?? null,
    bankBranch: raw.bankBranch ?? raw.BankBranch ?? null,
    departments: (raw.departments ?? raw.Departments ?? []).map(normalizeDepartment),
    roles: (raw.roles ?? raw.Roles ?? []).map((r) => ({
      code: r.code ?? r.Code ?? '',
      name: r.name ?? r.Name ?? '',
    })),
    managers: (raw.managers ?? raw.Managers ?? []).map(normalizeManager),
  }
}

function normalizeCompany(raw) {
  return {
    id: raw.id ?? raw.Id,
    name: raw.name ?? raw.Name ?? '',
  }
}

function normalizeHierarchyNode(raw) {
  return {
    id: raw.id ?? raw.Id,
    name: raw.name ?? raw.Name ?? '',
    employeeCode: raw.employeeCode ?? raw.EmployeeCode ?? null,
    designation: raw.designation ?? raw.Designation ?? null,
    departmentName: raw.departmentName ?? raw.DepartmentName ?? null,
    role: raw.role ?? raw.Role ?? null,
    status: raw.status ?? raw.Status ?? null,
    children: (raw.children ?? raw.Children ?? []).map(normalizeHierarchyNode),
  }
}

export function normalizeHierarchyResponse(raw) {
  return {
    companyId: raw.companyId ?? raw.CompanyId ?? null,
    companyName: raw.companyName ?? raw.CompanyName ?? null,
    totalEmployees: raw.totalEmployees ?? raw.TotalEmployees ?? 0,
    roots: (raw.roots ?? raw.Roots ?? []).map(normalizeHierarchyNode),
    companies: (raw.companies ?? raw.Companies ?? []).map(normalizeCompany),
    scopedToViewer: raw.scopedToViewer ?? raw.ScopedToViewer ?? false,
  }
}

export function fetchEmployeeFormData(companyId) {
  const params = companyId ? `?companyId=${companyId}` : ''
  return apiGet(`/api/employees/form-data${params}`).then((raw) => ({
    departments: (raw.departments ?? raw.Departments ?? []).map(normalizeDepartment),
    companies: (raw.companies ?? raw.Companies ?? []).map(normalizeCompany),
    roles: (raw.roles ?? raw.Roles ?? []).map((r) => ({
      code: r.code ?? r.Code ?? '',
      name: r.name ?? r.Name ?? '',
    })),
    managers: (raw.managers ?? raw.Managers ?? []).map(normalizeManager),
  }))
}

export function fetchEmployeeHierarchy(companyId) {
  const params = companyId ? `?companyId=${companyId}` : ''
  return apiGet(`/api/employees/hierarchy${params}`).then(normalizeHierarchyResponse)
}

export async function createEmployee(payload) {
  const raw = await apiPost('/api/employees', payload)
  return {
    id: raw.id ?? raw.Id,
    employeeId: raw.employeeId ?? raw.EmployeeId ?? null,
    message: raw.message ?? raw.Message ?? 'Employee added successfully.',
  }
}

export function fetchEmployees({ search, departmentId, page = 1, pageSize = 10 } = {}) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('pageSize', String(pageSize))
  if (search) params.set('search', search)
  if (departmentId) params.set('departmentId', String(departmentId))

  return apiGet(`/api/employees?${params}`).then(normalizeEmployeesResponse)
}

export function fetchEmployee(id) {
  return apiGet(`/api/employees/${id}`).then(normalizeEmployeeDetail)
}

export async function updateEmployee(id, payload) {
  const raw = await apiPut(`/api/employees/${id}`, payload)
  return {
    message: raw?.message ?? raw?.Message ?? 'Employee updated successfully.',
  }
}

function normalizeSalaryHistoryItem(raw) {
  return {
    id: raw.id ?? raw.Id,
    effectiveDate: raw.effectiveDate ?? raw.EffectiveDate ?? null,
    basicSalary: raw.basicSalary ?? raw.BasicSalary ?? 0,
    houseRentAllowance: raw.houseRentAllowance ?? raw.HouseRentAllowance ?? 0,
    medicalAllowance: raw.medicalAllowance ?? raw.MedicalAllowance ?? 0,
    transportAllowance: raw.transportAllowance ?? raw.TransportAllowance ?? 0,
    otherAllowance: raw.otherAllowance ?? raw.OtherAllowance ?? 0,
    grossSalary: raw.grossSalary ?? raw.GrossSalary ?? 0,
    changeReason: raw.changeReason ?? raw.ChangeReason ?? null,
    changedByName: raw.changedByName ?? raw.ChangedByName ?? null,
    createdAt: raw.createdAt ?? raw.CreatedAt ?? null,
    isCurrent: raw.isCurrent ?? raw.IsCurrent ?? false,
  }
}

function normalizeSalaryHistoryResponse(raw) {
  const emp = raw.employee ?? raw.Employee ?? {}
  return {
    employee: {
      id: emp.id ?? emp.Id,
      name: emp.name ?? emp.Name ?? '',
      employeeId: emp.employeeId ?? emp.EmployeeId ?? null,
      departmentName: emp.departmentName ?? emp.DepartmentName ?? null,
      basicSalary: emp.basicSalary ?? emp.BasicSalary ?? 0,
      houseRentAllowance: emp.houseRentAllowance ?? emp.HouseRentAllowance ?? 0,
      medicalAllowance: emp.medicalAllowance ?? emp.MedicalAllowance ?? 0,
      transportAllowance: emp.transportAllowance ?? emp.TransportAllowance ?? 0,
      otherAllowance: emp.otherAllowance ?? emp.OtherAllowance ?? 0,
      grossSalary: emp.grossSalary ?? emp.GrossSalary ?? 0,
    },
    history: (raw.history ?? raw.History ?? []).map(normalizeSalaryHistoryItem),
  }
}

export function fetchSalaryHistory(employeeId) {
  return apiGet(`/api/employees/${employeeId}/salary-history`).then(normalizeSalaryHistoryResponse)
}

export async function toggleEmployeeStatus(employeeId) {
  const raw = await apiPost(`/api/employees/${employeeId}/toggle-status`, {})
  return {
    message: raw?.message ?? raw?.Message ?? 'Employee status updated.',
  }
}

export async function terminateEmployee(employeeId, payload) {
  const raw = await apiPost(`/api/employees/${employeeId}/terminate`, payload)
  return {
    message: raw?.message ?? raw?.Message ?? 'Employee terminated successfully.',
  }
}

export async function reinstateEmployee(employeeId) {
  const raw = await apiPost(`/api/employees/${employeeId}/reinstate`, {})
  return {
    message: raw?.message ?? raw?.Message ?? 'Employee reinstated.',
  }
}
