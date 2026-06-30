import { apiGet, apiPost } from './apiClient'

function normalizeItem(raw) {
  return {
    id: raw.id ?? raw.Id,
    userId: raw.userId ?? raw.UserId,
    employeeName: raw.employeeName ?? raw.EmployeeName ?? '',
    designation: raw.designation ?? raw.Designation ?? null,
    requestDate: raw.requestDate ?? raw.RequestDate,
    punchIn: raw.punchIn ?? raw.PunchIn,
    punchOut: raw.punchOut ?? raw.PunchOut,
    entryType: raw.entryType ?? raw.EntryType ?? 'work',
    entryTypeLabel: raw.entryTypeLabel ?? raw.EntryTypeLabel ?? 'Work Time',
    durationMinutes: raw.durationMinutes ?? raw.DurationMinutes ?? 0,
    reason: raw.reason ?? raw.Reason ?? '',
    status: raw.status ?? raw.Status ?? 'pending',
    reviewedByName: raw.reviewedByName ?? raw.ReviewedByName ?? null,
    reviewedAt: raw.reviewedAt ?? raw.ReviewedAt ?? null,
    reviewNote: raw.reviewNote ?? raw.ReviewNote ?? null,
    attendanceId: raw.attendanceId ?? raw.AttendanceId ?? null,
    attendanceClockIn: raw.attendanceClockIn ?? raw.AttendanceClockIn ?? null,
    attendanceClockOut: raw.attendanceClockOut ?? raw.AttendanceClockOut ?? null,
    attendanceTotalHours: raw.attendanceTotalHours ?? raw.AttendanceTotalHours ?? null,
  }
}

export function fetchTimeRequestsAdmin({ status } = {}) {
  const params = new URLSearchParams()
  if (status) params.set('status', status)
  const query = params.toString() ? `?${params.toString()}` : ''
  return apiGet(`/api/time-requests-admin${query}`).then((raw) => ({
    items: (raw.items ?? raw.Items ?? []).map(normalizeItem),
    pendingCount: raw.pendingCount ?? raw.PendingCount ?? 0,
    canApprove: raw.canApprove ?? raw.CanApprove ?? false,
    statusFilter: raw.statusFilter ?? raw.StatusFilter ?? '',
  }))
}

export async function approveTimeRequest(id, note) {
  const raw = await apiPost(`/api/time-requests-admin/${id}/approve`, { note: note || undefined })
  return { message: raw.message ?? raw.Message ?? 'Time request approved and applied.' }
}

export async function rejectTimeRequest(id, note) {
  const raw = await apiPost(`/api/time-requests-admin/${id}/reject`, { note })
  return { message: raw.message ?? raw.Message ?? 'Time request rejected.' }
}
