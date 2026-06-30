import { apiDelete, apiGet, apiPost } from './apiClient'

function normalizeShiftOption(raw) {
  return {
    id: raw.id ?? raw.Id,
    name: raw.name ?? raw.Name ?? '',
    startTime: raw.startTime ?? raw.StartTime ?? '',
    endTime: raw.endTime ?? raw.EndTime ?? '',
  }
}

function normalizeOverride(raw) {
  return {
    id: raw.id ?? raw.Id,
    overrideType: raw.overrideType ?? raw.OverrideType ?? '',
    overrideDate: raw.overrideDate ?? raw.OverrideDate ?? null,
    weekday: raw.weekday ?? raw.Weekday ?? null,
    overrideMonth: raw.overrideMonth ?? raw.OverrideMonth ?? null,
    shiftId: raw.shiftId ?? raw.ShiftId ?? null,
    shiftName: raw.shiftName ?? raw.ShiftName ?? null,
    customStart: raw.customStart ?? raw.CustomStart ?? null,
    customEnd: raw.customEnd ?? raw.CustomEnd ?? null,
    notes: raw.notes ?? raw.Notes ?? null,
  }
}

export function normalizeShiftSchedulePage(raw) {
  if (!raw) return null
  return {
    needsUpgrade: raw.needsUpgrade ?? raw.NeedsUpgrade ?? false,
    canSchedule: raw.canSchedule ?? raw.CanSchedule ?? false,
    employees: (raw.employees ?? raw.Employees ?? []).map((e) => ({
      id: e.id ?? e.Id,
      name: e.name ?? e.Name ?? '',
      employeeCode: e.employeeCode ?? e.EmployeeCode ?? null,
      shiftName: e.shiftName ?? e.ShiftName ?? null,
    })),
    selectedEmployee: raw.selectedEmployee ?? raw.SelectedEmployee
      ? {
          id: (raw.selectedEmployee ?? raw.SelectedEmployee).id ?? (raw.selectedEmployee ?? raw.SelectedEmployee).Id,
          name: (raw.selectedEmployee ?? raw.SelectedEmployee).name ?? (raw.selectedEmployee ?? raw.SelectedEmployee).Name ?? '',
          employeeCode: (raw.selectedEmployee ?? raw.SelectedEmployee).employeeCode ?? (raw.selectedEmployee ?? raw.SelectedEmployee).EmployeeCode ?? null,
          designation: (raw.selectedEmployee ?? raw.SelectedEmployee).designation ?? (raw.selectedEmployee ?? raw.SelectedEmployee).Designation ?? null,
          shiftId: (raw.selectedEmployee ?? raw.SelectedEmployee).shiftId ?? (raw.selectedEmployee ?? raw.SelectedEmployee).ShiftId ?? null,
          shiftName: (raw.selectedEmployee ?? raw.SelectedEmployee).shiftName ?? (raw.selectedEmployee ?? raw.SelectedEmployee).ShiftName ?? null,
          shiftStart: (raw.selectedEmployee ?? raw.SelectedEmployee).shiftStart ?? (raw.selectedEmployee ?? raw.SelectedEmployee).ShiftStart ?? null,
          shiftEnd: (raw.selectedEmployee ?? raw.SelectedEmployee).shiftEnd ?? (raw.selectedEmployee ?? raw.SelectedEmployee).ShiftEnd ?? null,
        }
      : null,
    shifts: (raw.shifts ?? raw.Shifts ?? []).map(normalizeShiftOption),
    overrides: (raw.overrides ?? raw.Overrides ?? []).map(normalizeOverride),
  }
}

export function fetchShiftSchedulePage(employeeId) {
  const params = employeeId ? `?employeeId=${employeeId}` : ''
  return apiGet(`/api/shift-schedule${params}`).then(normalizeShiftSchedulePage)
}

export function saveShiftOverride(payload) {
  return apiPost('/api/shift-schedule/overrides', payload).then((raw) => ({
    message: raw.message ?? raw.Message ?? 'Shift schedule saved.',
  }))
}

export function deleteShiftOverride(id, employeeId) {
  return apiDelete(`/api/shift-schedule/overrides/${id}?employeeId=${employeeId}`).then((raw) => ({
    message: raw.message ?? raw.Message ?? 'Override removed.',
  }))
}
