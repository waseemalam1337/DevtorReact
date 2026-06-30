import { apiDelete, apiGet, apiPost, apiPut } from './apiClient'

function normalizeShift(raw) {
  return {
    id: raw.id ?? raw.Id,
    companyId: raw.companyId ?? raw.CompanyId,
    name: raw.name ?? raw.Name ?? '',
    startTime: raw.startTime ?? raw.StartTime ?? '',
    endTime: raw.endTime ?? raw.EndTime ?? '',
    breakMinutes: raw.breakMinutes ?? raw.BreakMinutes ?? 0,
    graceMinutes: raw.graceMinutes ?? raw.GraceMinutes ?? 0,
    daysOfWeek: raw.daysOfWeek ?? raw.DaysOfWeek ?? [1, 2, 3, 4, 5],
    isNightShift: raw.isNightShift ?? raw.IsNightShift ?? false,
    status: raw.status ?? raw.Status ?? 'active',
    companyName: raw.companyName ?? raw.CompanyName ?? null,
    assignedCount: raw.assignedCount ?? raw.AssignedCount ?? 0,
    durationHours: raw.durationHours ?? raw.DurationHours ?? 0,
  }
}

function normalizeShiftOption(raw) {
  return {
    id: raw.id ?? raw.Id,
    name: raw.name ?? raw.Name ?? '',
    startTime: raw.startTime ?? raw.StartTime ?? '',
    endTime: raw.endTime ?? raw.EndTime ?? '',
  }
}

function normalizeEmployee(raw) {
  return {
    id: raw.id ?? raw.Id,
    companyId: raw.companyId ?? raw.CompanyId,
    name: raw.name ?? raw.Name ?? '',
    email: raw.email ?? raw.Email ?? '',
    employeeCode: raw.employeeCode ?? raw.EmployeeCode ?? null,
    departmentName: raw.departmentName ?? raw.DepartmentName ?? null,
    companyName: raw.companyName ?? raw.CompanyName ?? null,
    shiftId: raw.shiftId ?? raw.ShiftId ?? null,
    shiftName: raw.shiftName ?? raw.ShiftName ?? null,
  }
}

function normalizeActiveShiftsByCompany(raw) {
  const source = raw.activeShiftsByCompany ?? raw.ActiveShiftsByCompany ?? {}
  const result = {}
  Object.entries(source).forEach(([key, list]) => {
    result[Number(key)] = (list ?? []).map(normalizeShiftOption)
  })
  return result
}

export function normalizeShiftsPage(raw) {
  if (!raw) return null
  return {
    shifts: (raw.shifts ?? raw.Shifts ?? []).map(normalizeShift),
    employees: (raw.employees ?? raw.Employees ?? []).map(normalizeEmployee),
    companies: (raw.companies ?? raw.Companies ?? []).map((c) => ({
      id: c.id ?? c.Id,
      name: c.name ?? c.Name ?? '',
    })),
    activeShiftsByCompany: normalizeActiveShiftsByCompany(raw),
    canManage: raw.canManage ?? raw.CanManage ?? false,
    showCompany: raw.showCompany ?? raw.ShowCompany ?? false,
  }
}

export function fetchShiftsPage() {
  return apiGet('/api/shifts').then(normalizeShiftsPage)
}

export function fetchShiftHistory(employeeId) {
  return apiGet(`/api/shifts/employees/${employeeId}/history`).then((raw) =>
    (raw ?? []).map((item) => ({
      effectiveDate: item.effectiveDate ?? item.EffectiveDate,
      shiftName: item.shiftName ?? item.ShiftName ?? null,
      assignedByName: item.assignedByName ?? item.AssignedByName ?? null,
      notes: item.notes ?? item.Notes ?? null,
    }))
  )
}

export function createShift(payload) {
  return apiPost('/api/shifts', payload).then((raw) => ({
    message: raw.message ?? raw.Message,
    id: raw.id ?? raw.Id,
  }))
}

export function updateShift(id, payload) {
  return apiPut(`/api/shifts/${id}`, payload).then((raw) => ({
    message: raw.message ?? raw.Message,
  }))
}

export function deleteShift(id) {
  return apiDelete(`/api/shifts/${id}`).then((raw) => ({
    message: raw.message ?? raw.Message,
  }))
}

export function assignShift(payload) {
  return apiPost('/api/shifts/assign', payload).then((raw) => ({
    message: raw.message ?? raw.Message,
  }))
}

export function bulkAssignShift(payload) {
  return apiPost('/api/shifts/bulk-assign', payload).then((raw) => ({
    message: raw.message ?? raw.Message,
  }))
}
