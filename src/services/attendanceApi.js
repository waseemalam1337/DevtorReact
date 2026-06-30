import { apiGet, apiPost, apiPut } from './apiClient'
import { normalizeAttendanceDetail, normalizeCalendarResponse } from '../utils/normalizeAttendanceDetail'
import { normalizeAttendanceOverview } from '../utils/normalizeAttendanceOverview'

export function fetchAttendanceCalendar({ month, year, employeeId } = {}) {
  const params = new URLSearchParams()
  if (month) params.set('month', String(month))
  if (year) params.set('year', String(year))
  if (employeeId) params.set('employeeId', String(employeeId))

  const query = params.toString()
  return apiGet(`/api/attendance/calendar${query ? `?${query}` : ''}`).then(normalizeCalendarResponse)
}

export function fetchAttendanceDetail(attendanceId) {
  if (!attendanceId) {
    return Promise.reject(new Error('Attendance record not found.'))
  }
  return apiGet(`/api/attendance/${attendanceId}/detail`).then(normalizeAttendanceDetail)
}

export function createAttendance(payload) {
  return apiPost('/api/attendance', payload)
}

export function updateAttendance(attendanceId, payload) {
  return apiPut(`/api/attendance/${attendanceId}`, payload)
}

export function forceClockOut(attendanceId, payload) {
  return apiPost(`/api/attendance/${attendanceId}/force-clockout`, payload)
}

export function addAttendancePunch(attendanceId, payload) {
  return apiPost(`/api/attendance/${attendanceId}/punches`, payload)
}

function normalizeClockAction(raw) {
  return {
    message: raw.message ?? raw.Message,
    attendanceId: raw.attendanceId ?? raw.AttendanceId,
    clockInTime: raw.clockInTime ?? raw.ClockInTime ?? null,
    clockOutTime: raw.clockOutTime ?? raw.ClockOutTime ?? null,
    isClockedIn: raw.isClockedIn ?? raw.IsClockedIn ?? false,
    isShiftDone: raw.isShiftDone ?? raw.IsShiftDone ?? false,
    hoursWorked: raw.hoursWorked ?? raw.HoursWorked ?? null,
  }
}

function normalizeTodayBreak(raw) {
  return {
    id: raw.id ?? raw.Id,
    breakType: raw.breakType ?? raw.BreakType ?? 'other',
    breakStart: raw.breakStart ?? raw.BreakStart ?? '',
    breakEnd: raw.breakEnd ?? raw.BreakEnd ?? null,
    durationMinutes: raw.durationMinutes ?? raw.DurationMinutes ?? null,
    isOngoing: raw.isOngoing ?? raw.IsOngoing ?? false,
  }
}

export function normalizeTodayAttendance(raw) {
  if (!raw) return null

  return {
    date: raw.date ?? raw.Date,
    dateLabel: raw.dateLabel ?? raw.DateLabel,
    shortDateLabel: raw.shortDateLabel ?? raw.ShortDateLabel ?? null,
    notStarted: raw.notStarted ?? raw.NotStarted ?? true,
    isClockedIn: raw.isClockedIn ?? raw.IsClockedIn ?? false,
    isClockedOut: raw.isClockedOut ?? raw.IsClockedOut ?? false,
    isOnBreak: raw.isOnBreak ?? raw.IsOnBreak ?? false,
    attendanceId: raw.attendanceId ?? raw.AttendanceId ?? 0,
    clockInTime: raw.clockInTime ?? raw.ClockInTime ?? null,
    clockOutTime: raw.clockOutTime ?? raw.ClockOutTime ?? null,
    firstInTime: raw.firstInTime ?? raw.FirstInTime ?? null,
    hoursWorked: raw.hoursWorked ?? raw.HoursWorked ?? null,
    sessionsCount: raw.sessionsCount ?? raw.SessionsCount ?? 0,
    shiftName: raw.shiftName ?? raw.ShiftName ?? null,
    shiftStart: raw.shiftStart ?? raw.ShiftStart ?? null,
    shiftEnd: raw.shiftEnd ?? raw.ShiftEnd ?? null,
    openBreak: raw.openBreak ?? raw.OpenBreak
      ? normalizeTodayBreak(raw.openBreak ?? raw.OpenBreak)
      : null,
    todayBreaks: (raw.todayBreaks ?? raw.TodayBreaks ?? []).map(normalizeTodayBreak),
    sessionStartAt: raw.sessionStartAt ?? raw.SessionStartAt ?? null,
    completedSeconds: raw.completedSeconds ?? raw.CompletedSeconds ?? 0,
    manualBreakSeconds: raw.manualBreakSeconds ?? raw.ManualBreakSeconds ?? 0,
  }
}

export function fetchTodayAttendance() {
  return apiGet('/api/attendance/today').then(normalizeTodayAttendance)
}

export function startBreak(breakType) {
  return apiPost('/api/attendance/break-start', { breakType }).then((raw) => ({
    message: raw.message ?? raw.Message,
    today: normalizeTodayAttendance(raw.today ?? raw.Today),
  }))
}

export function endBreak() {
  return apiPost('/api/attendance/break-end', {}).then((raw) => ({
    message: raw.message ?? raw.Message,
    today: normalizeTodayAttendance(raw.today ?? raw.Today),
  }))
}

export function clockIn() {
  return apiPost('/api/attendance/clock-in', {}).then(normalizeClockAction)
}

export function clockOut() {
  return apiPost('/api/attendance/clock-out', {}).then(normalizeClockAction)
}

export function fetchAttendanceOverview({
  view = 'daily',
  date,
  month,
  year,
  departmentId,
  search,
} = {}) {
  const params = new URLSearchParams()
  params.set('view', view)
  if (date) params.set('date', date)
  if (month) params.set('month', String(month))
  if (year) params.set('year', String(year))
  if (departmentId) params.set('departmentId', String(departmentId))
  if (search) params.set('search', search)

  return apiGet(`/api/attendance/overview?${params}`).then(normalizeAttendanceOverview)
}

export function recalcAttendanceViolations(payload) {
  return apiPost('/api/attendance/recalc-violations', payload).then((raw) => ({
    message: raw.message ?? raw.Message,
    count: raw.count ?? raw.Count ?? 0,
  }))
}
