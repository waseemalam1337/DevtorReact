function ensureSeconds(time) {
  if (!time) return null
  const value = String(time).trim()
  const parts = value.split(':')
  if (parts.length === 2) return `${value}:00`
  return value
}

function toDateString(date) {
  if (!date) return null
  if (typeof date === 'string') return date.split('T')[0]
  if (typeof date === 'object' && date.year && date.month && date.day) {
    return `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`
  }
  return String(date)
}

export function combineDateTime(date, time) {
  const dateStr = toDateString(date)
  const timeStr = ensureSeconds(time)
  if (!dateStr || !timeStr) return null
  return `${dateStr}T${timeStr}`
}

function normalizeBreaks(breaks, date) {
  return (breaks ?? []).map((b) => {
    const breakType = b.breakType ?? b.BreakType
    const breakStart = b.breakStart ?? b.BreakStart
    const breakEnd = b.breakEnd ?? b.BreakEnd
    const breakStartAt = b.breakStartAt ?? b.BreakStartAt ?? combineDateTime(date, breakStart)
    const breakEndAt = b.breakEndAt ?? b.BreakEndAt ?? combineDateTime(date, breakEnd)

    return {
      id: b.id ?? b.Id,
      breakType,
      breakStart: ensureSeconds(breakStart),
      breakEnd: ensureSeconds(breakEnd),
      breakStartAt,
      breakEndAt,
      durationMinutes: b.durationMinutes ?? b.DurationMinutes,
      source: b.source ?? b.Source,
      adminNote: b.adminNote ?? b.AdminNote,
      addedByName: b.addedByName ?? b.AddedByName,
      createdAt: b.createdAt ?? b.CreatedAt,
    }
  })
}

function normalizeForcedClockouts(forced, date, clockOut, notes) {
  const list = (forced ?? []).map((f) => ({
    id: f.id ?? f.Id,
    forcedAt: f.forcedAt ?? f.ForcedAt ?? combineDateTime(date, clockOut),
    reason: f.reason ?? f.Reason,
    forcedByName: f.forcedByName ?? f.ForcedByName,
    createdAt: f.createdAt ?? f.CreatedAt,
  }))

  if (list.length === 0 && notes?.toLowerCase().includes('forced')) {
    const clockOutAt = combineDateTime(date, clockOut)
    if (clockOutAt) {
      list.push({
        id: 'note-forced',
        forcedAt: clockOutAt,
        reason: notes.replace(/\[Force clock-out\]/gi, '').replace(/forced clock-out by hr\/admin/gi, '').trim()
          || 'Forced clock-out by HR/Admin',
        forcedByName: null,
        createdAt: null,
      })
    }
  }

  return list
}

function normalizeShift(shift) {
  if (!shift) return null
  return {
    name: shift.name ?? shift.Name,
    start: shift.start ?? shift.Start,
    end: shift.end ?? shift.End,
  }
}

export function normalizeAttendanceDetail(raw) {
  if (!raw) return null

  const date = raw.date ?? raw.Date
  const clockIn = raw.clockIn ?? raw.ClockIn
  const clockOut = raw.clockOut ?? raw.ClockOut
  const clockInAt = raw.clockInAt ?? raw.ClockInAt ?? combineDateTime(date, clockIn)
  const clockOutAt = raw.clockOutAt ?? raw.ClockOutAt ?? combineDateTime(date, clockOut)
  const hours = raw.hours ?? raw.Hours
  const isActive = raw.isActive ?? raw.IsActive ?? (Boolean(clockIn) && !clockOut)

  const breaks = normalizeBreaks(raw.breaks ?? raw.Breaks, date)
  const forcedClockouts = normalizeForcedClockouts(
    raw.forcedClockouts ?? raw.ForcedClockouts,
    date,
    clockOut,
    raw.notes ?? raw.Notes,
  )

  let firstIn = raw.firstIn ?? raw.FirstIn
  if (!firstIn && clockIn) firstIn = ensureSeconds(clockIn)
  breaks.filter((b) => b.breakType === 'added_punch' && b.breakStartAt).forEach((b) => {
    const t = ensureSeconds(b.breakStart)
    if (!firstIn || (t && t < firstIn)) firstIn = t
  })

  const awayCount = breaks.filter((b) => b.breakType === 'away' && b.breakEndAt).length
  let subtitle = raw.subtitle ?? raw.Subtitle
  if (!subtitle) {
    subtitle = awayCount > 0 ? `${awayCount + 1} work sessions` : '1 work session'
  }

  return {
    id: raw.id ?? raw.Id,
    userId: raw.userId ?? raw.UserId,
    employeeName: raw.employeeName ?? raw.EmployeeName,
    date: toDateString(date),
    dateLabel: raw.dateLabel ?? raw.DateLabel,
    subtitle,
    clockIn,
    clockOut,
    clockInAt,
    clockOutAt,
    firstIn,
    lastOut: isActive ? null : (raw.lastOut ?? raw.LastOut ?? ensureSeconds(clockOut)),
    hours,
    totalHours: raw.totalHours ?? raw.TotalHours,
    status: raw.status ?? raw.Status,
    notes: raw.notes ?? raw.Notes,
    isLate: raw.isLate ?? raw.IsLate ?? false,
    lateMinutes: raw.lateMinutes ?? raw.LateMinutes ?? 0,
    isLeaveEarly: raw.isLeaveEarly ?? raw.IsLeaveEarly ?? false,
    leaveEarlyMinutes: raw.leaveEarlyMinutes ?? raw.LeaveEarlyMinutes ?? 0,
    isActive,
    sessionCount: raw.sessionCount ?? raw.SessionCount ?? awayCount,
    awayMinutes: raw.awayMinutes ?? raw.AwayMinutes ?? 0,
    canEditPunch: raw.canEditPunch ?? raw.CanEditPunch ?? false,
    shift: normalizeShift(raw.shift ?? raw.Shift),
    breaks,
    forcedClockouts,
  }
}

export function getDayAttendanceId(day) {
  const id = day?.attendanceId ?? day?.AttendanceId
  return id != null ? Number(id) : null
}

export function normalizeCalendarDay(day) {
  if (!day) return null

  if (day.isEmpty ?? day.IsEmpty) {
    return { isEmpty: true, day: 0 }
  }

  const date = toDateString(day.date ?? day.Date)
  const isFuture = day.isFuture ?? day.IsFuture ?? false
  const isWeekend = day.isWeekend ?? day.IsWeekend ?? false
  const attendanceId = getDayAttendanceId(day)
  const isActiveSession = day.isActiveSession ?? day.IsActiveSession ?? false

  return {
    date,
    day: day.day ?? day.Day,
    attendanceId,
    employeeId: day.employeeId ?? day.EmployeeId,
    clockIn: day.clockIn ?? day.ClockIn,
    clockOut: day.clockOut ?? day.ClockOut,
    status: day.status ?? day.Status,
    label: day.label ?? day.Label,
    timeRange: day.timeRange ?? day.TimeRange,
    hours: day.hours ?? day.Hours,
    isToday: day.isToday ?? day.IsToday ?? false,
    isFuture,
    isWeekend,
    isLate: day.isLate ?? day.IsLate ?? false,
    isLeaveEarly: day.isLeaveEarly ?? day.IsLeaveEarly ?? false,
    isActiveSession,
    isEmpty: false,
    showViewButton: day.showViewButton ?? day.ShowViewButton ?? false,
    showEditButton: day.showEditButton ?? day.ShowEditButton ?? false,
    showForceOutButton: day.showForceOutButton ?? day.ShowForceOutButton ?? false,
    showAddButton: day.showAddButton ?? day.ShowAddButton ?? false,
  }
}

export function resolveDayActions(day, userRole) {
  const normalized = normalizeCalendarDay(day)
  if (!normalized || normalized.isEmpty) return normalized

  const canEdit = ['superadmin', 'companyadmin', 'hr', 'finance'].includes(userRole)
  const canForce = ['superadmin', 'companyadmin', 'hr'].includes(userRole)
  const hasAttendance = Boolean(normalized.attendanceId)

  if (!normalized.isFuture && hasAttendance) {
    normalized.showViewButton = true
    if (!normalized.showEditButton) normalized.showEditButton = canEdit
    if (!normalized.showForceOutButton) {
      normalized.showForceOutButton = canForce && normalized.isActiveSession
    }
  }

  if (!normalized.isFuture && !hasAttendance && canEdit && !normalized.isWeekend) {
    if (!normalized.showAddButton) normalized.showAddButton = true
  }

  return normalized
}

export function normalizeCalendarResponse(raw) {
  if (!raw) return raw
  return {
    ...raw,
    month: raw.month ?? raw.Month,
    year: raw.year ?? raw.Year,
    selectedEmployee: raw.selectedEmployee ?? raw.SelectedEmployee,
    employees: raw.employees ?? raw.Employees ?? [],
    stats: raw.stats ?? raw.Stats,
    records: (raw.records ?? raw.Records ?? []).map((row) => ({
      ...row,
      id: row.id ?? row.Id,
      date: row.date ?? row.Date,
      clockIn: row.clockIn ?? row.ClockIn,
      firstIn: row.firstIn ?? row.FirstIn ?? row.clockIn ?? row.ClockIn,
      clockOut: row.clockOut ?? row.ClockOut,
      hours: row.hours ?? row.Hours,
      status: row.status ?? row.Status,
      sessionsCount: row.sessionsCount ?? row.SessionsCount ?? 0,
      isActiveSession: row.isActiveSession ?? row.IsActiveSession ?? false,
      sessionStartAt: row.sessionStartAt ?? row.SessionStartAt ?? null,
      completedSeconds: row.completedSeconds ?? row.CompletedSeconds ?? 0,
      manualBreakSeconds: row.manualBreakSeconds ?? row.ManualBreakSeconds ?? 0,
    })),
    days: (raw.days ?? raw.Days ?? []).map(normalizeCalendarDay),
  }
}

export function formatEditDateLabel(dateStr) {
  if (!dateStr) return ''
  const d = new Date(`${dateStr}T12:00:00`)
  if (Number.isNaN(d.getTime())) return dateStr
  const day = String(d.getDate()).padStart(2, '0')
  const month = d.toLocaleDateString('en-GB', { month: 'short' })
  const year = d.getFullYear()
  const weekday = d.toLocaleDateString('en-GB', { weekday: 'short' })
  return `${day} ${month} ${year}, ${weekday}`
}

export function toFormStatus(value) {
  if (!value) return 'present'
  return String(value).toLowerCase().replace(/\s+/g, '_')
}
