import { apiDelete, apiGet, apiPost } from './apiClient'

function normalizeItem(raw) {
  return {
    id: raw.id ?? raw.Id,
    leaveType: raw.leaveType ?? raw.LeaveType ?? 'annual',
    leaveTypeLabel: raw.leaveTypeLabel ?? raw.LeaveTypeLabel ?? '',
    fromDate: raw.fromDate ?? raw.FromDate ?? '',
    toDate: raw.toDate ?? raw.ToDate ?? '',
    totalDays: raw.totalDays ?? raw.TotalDays ?? 0,
    reason: raw.reason ?? raw.Reason ?? '',
    status: raw.status ?? raw.Status ?? 'pending',
    approvedByName: raw.approvedByName ?? raw.ApprovedByName ?? null,
    rejectionReason: raw.rejectionReason ?? raw.RejectionReason ?? null,
    canCancel: raw.canCancel ?? raw.CanCancel ?? false,
  }
}

function normalizeBalance(raw) {
  return {
    annualQuota: raw.annualQuota ?? raw.AnnualQuota ?? 0,
    annualUsed: raw.annualUsed ?? raw.AnnualUsed ?? 0,
    sickQuota: raw.sickQuota ?? raw.SickQuota ?? 0,
    sickUsed: raw.sickUsed ?? raw.SickUsed ?? 0,
  }
}

export function fetchMyLeaves() {
  return apiGet('/api/my-leaves').then((raw) => ({
    balance: normalizeBalance(raw.balance ?? raw.Balance ?? {}),
    items: (raw.items ?? raw.Items ?? []).map(normalizeItem),
  }))
}

export async function applyLeave(payload) {
  const raw = await apiPost('/api/my-leaves', payload)
  return { message: raw.message ?? raw.Message ?? 'Leave request submitted.' }
}

export async function cancelLeave(id) {
  const raw = await apiDelete(`/api/my-leaves/${id}`)
  return { message: raw.message ?? raw.Message ?? 'Leave request cancelled.' }
}
