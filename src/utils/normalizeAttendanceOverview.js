function normalizeEmployee(raw) {
  const e = raw?.employee ?? raw?.Employee ?? raw
  return {
    id: e?.id ?? e?.Id,
    name: e?.name ?? e?.Name ?? '',
    employeeCode: e?.employeeCode ?? e?.EmployeeCode ?? null,
    departmentName: e?.departmentName ?? e?.DepartmentName ?? null,
  }
}

function normalizeShift(raw) {
  if (!raw) return null
  return {
    name: raw.name ?? raw.Name ?? null,
    start: raw.start ?? raw.Start ?? null,
    end: raw.end ?? raw.End ?? null,
    isOverride: raw.isOverride ?? raw.IsOverride ?? false,
  }
}

function normalizeDailyRow(raw) {
  return {
    employee: normalizeEmployee(raw),
    attendanceId: raw.attendanceId ?? raw.AttendanceId ?? null,
    status: raw.status ?? raw.Status ?? '',
    rawStatus: raw.rawStatus ?? raw.RawStatus ?? '',
    clockIn: raw.clockIn ?? raw.ClockIn ?? null,
    clockOut: raw.clockOut ?? raw.ClockOut ?? null,
    hours: raw.hours ?? raw.Hours ?? null,
    isLate: raw.isLate ?? raw.IsLate ?? false,
    lateMinutes: raw.lateMinutes ?? raw.LateMinutes ?? 0,
    isLeaveEarly: raw.isLeaveEarly ?? raw.IsLeaveEarly ?? false,
    leaveEarlyMinutes: raw.leaveEarlyMinutes ?? raw.LeaveEarlyMinutes ?? 0,
    isActive: raw.isActive ?? raw.IsActive ?? false,
    shift: normalizeShift(raw.shift ?? raw.Shift),
    holiday: raw.holiday ?? raw.Holiday ?? null,
    notes: raw.notes ?? raw.Notes ?? '',
    canEdit: raw.canEdit ?? raw.CanEdit ?? false,
    canAdd: raw.canAdd ?? raw.CanAdd ?? false,
    canForceOut: raw.canForceOut ?? raw.CanForceOut ?? false,
  }
}

function normalizeDayCell(raw) {
  return {
    day: raw.day ?? raw.Day,
    date: raw.date ?? raw.Date,
    label: raw.label ?? raw.Label ?? '',
    status: raw.status ?? raw.Status ?? '',
    title: raw.title ?? raw.Title ?? '',
    cellClass: raw.cellClass ?? raw.CellClass ?? '',
  }
}

function normalizeMonthlyRow(raw) {
  return {
    employee: normalizeEmployee(raw),
    present: raw.present ?? raw.Present ?? 0,
    absent: raw.absent ?? raw.Absent ?? 0,
    late: raw.late ?? raw.Late ?? 0,
    leaveEarly: raw.leaveEarly ?? raw.LeaveEarly ?? 0,
    hours: raw.hours ?? raw.Hours ?? 0,
    tardyViolations: raw.tardyViolations ?? raw.TardyViolations ?? 0,
    leaveEarlyViolations: raw.leaveEarlyViolations ?? raw.LeaveEarlyViolations ?? 0,
    rowHighlight: raw.rowHighlight ?? raw.RowHighlight ?? 'none',
    days: (raw.days ?? raw.Days ?? []).map(normalizeDayCell),
  }
}

export function normalizeAttendanceOverview(raw) {
  if (!raw) return null

  return {
    view: raw.view ?? raw.View ?? 'daily',
    date: raw.date ?? raw.Date ?? null,
    month: raw.month ?? raw.Month,
    year: raw.year ?? raw.Year,
    dateLabel: raw.dateLabel ?? raw.DateLabel ?? null,
    monthLabel: raw.monthLabel ?? raw.MonthLabel ?? null,
    stats: {
      present: raw.stats?.present ?? raw.Stats?.Present ?? 0,
      absent: raw.stats?.absent ?? raw.Stats?.Absent ?? 0,
      late: raw.stats?.late ?? raw.Stats?.Late ?? 0,
      leaveEarly: raw.stats?.leaveEarly ?? raw.Stats?.LeaveEarly ?? 0,
      activeNow: raw.stats?.activeNow ?? raw.Stats?.ActiveNow ?? 0,
    },
    policy: raw.policy ?? raw.Policy ?? null,
    departments: (raw.departments ?? raw.Departments ?? []).map((d) => ({
      id: d.id ?? d.Id,
      name: d.name ?? d.Name,
    })),
    workdays: raw.workdays ?? raw.Workdays ?? [],
    dailyRows: (raw.dailyRows ?? raw.DailyRows ?? []).map(normalizeDailyRow),
    monthlyRows: (raw.monthlyRows ?? raw.MonthlyRows ?? []).map(normalizeMonthlyRow),
    canEdit: raw.canEdit ?? raw.CanEdit ?? false,
    canForceOut: raw.canForceOut ?? raw.CanForceOut ?? false,
  }
}
