import { apiGet, apiPost } from './apiClient'

function normalizeItem(raw) {
  return {
    id: raw.id ?? raw.Id,
    userId: raw.userId ?? raw.UserId,
    employeeName: raw.employeeName ?? raw.EmployeeName ?? '',
    designation: raw.designation ?? raw.Designation ?? null,
    leaveType: raw.leaveType ?? raw.LeaveType ?? '',
    leaveTypeLabel: raw.leaveTypeLabel ?? raw.LeaveTypeLabel ?? '',
    fromDate: raw.fromDate ?? raw.FromDate,
    toDate: raw.toDate ?? raw.ToDate,
    totalDays: raw.totalDays ?? raw.TotalDays ?? 0,
    reason: raw.reason ?? raw.Reason ?? '',
    status: raw.status ?? raw.Status ?? 'pending',
    approvedByName: raw.approvedByName ?? raw.ApprovedByName ?? null,
    approvedAt: raw.approvedAt ?? raw.ApprovedAt ?? null,
    rejectionReason: raw.rejectionReason ?? raw.RejectionReason ?? null,
    createdAt: raw.createdAt ?? raw.CreatedAt ?? null,
  }
}

export function fetchLeavesAdmin({ status } = {}) {
  const params = new URLSearchParams()
  if (status) params.set('status', status)
  const query = params.toString() ? `?${params.toString()}` : ''
  return apiGet(`/api/leaves-admin${query}`).then((raw) => ({
    items: (raw.items ?? raw.Items ?? []).map(normalizeItem),
    pendingCount: raw.pendingCount ?? raw.PendingCount ?? 0,
    canApprove: raw.canApprove ?? raw.CanApprove ?? false,
    statusFilter: raw.statusFilter ?? raw.StatusFilter ?? '',
  }))
}

export async function approveLeave(id) {
  const raw = await apiPost(`/api/leaves-admin/${id}/approve`, {})
  return { message: raw.message ?? raw.Message ?? 'Leave approved.' }
}

export async function rejectLeave(id, note) {
  const raw = await apiPost(`/api/leaves-admin/${id}/reject`, { note })
  return { message: raw.message ?? raw.Message ?? 'Leave rejected.' }
}
