import { apiGet } from './apiClient'

function normalizeTodayAttendance(raw) {
  if (!raw) return null

  return {
    isClockedIn: raw.isClockedIn ?? raw.IsClockedIn ?? false,
    isShiftDone: raw.isShiftDone ?? raw.IsShiftDone ?? false,
    clockInTime: raw.clockInTime ?? raw.ClockInTime ?? null,
    hoursWorked: raw.hoursWorked ?? raw.HoursWorked ?? null,
  }
}

function normalizeEmployeeDashboard(raw) {
  if (!raw) return null

  return {
    designation: raw.designation ?? raw.Designation ?? null,
    departmentName: raw.departmentName ?? raw.DepartmentName ?? null,
    todayAttendance: normalizeTodayAttendance(raw.todayAttendance ?? raw.TodayAttendance),
    presentDays: raw.presentDays ?? raw.PresentDays ?? 0,
    absentDays: raw.absentDays ?? raw.AbsentDays ?? 0,
    leaveDays: raw.leaveDays ?? raw.LeaveDays ?? 0,
    totalHours: raw.totalHours ?? raw.TotalHours ?? 0,
    annualLeaveLeft: raw.annualLeaveLeft ?? raw.AnnualLeaveLeft ?? 0,
    sickLeaveLeft: raw.sickLeaveLeft ?? raw.SickLeaveLeft ?? 0,
    annualLeaveQuota: raw.annualLeaveQuota ?? raw.AnnualLeaveQuota ?? 0,
    sickLeaveQuota: raw.sickLeaveQuota ?? raw.SickLeaveQuota ?? 0,
    openDisputes: raw.openDisputes ?? raw.OpenDisputes ?? 0,
    latestPayslip: raw.latestPayslip ?? raw.LatestPayslip ?? null,
    recentAttendance: raw.recentAttendance ?? raw.RecentAttendance ?? [],
    recentLeaves: raw.recentLeaves ?? raw.RecentLeaves ?? [],
  }
}

function normalizeDashboard(raw) {
  const type = raw.type ?? raw.Type ?? 'admin'

  return {
    type,
    employee: normalizeEmployeeDashboard(raw.employee ?? raw.Employee),
    admin: raw.admin ?? raw.Admin ?? null,
  }
}

export function fetchDashboard() {
  return apiGet('/api/dashboard').then(normalizeDashboard)
}
