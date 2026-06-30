import { apiGet, apiPut } from './apiClient'

function normalizeItem(raw) {
  return {
    id: raw.id ?? raw.Id,
    userId: raw.userId ?? raw.UserId,
    employeeName: raw.employeeName ?? raw.EmployeeName ?? '',
    designation: raw.designation ?? raw.Designation ?? null,
    disputeDate: raw.disputeDate ?? raw.DisputeDate,
    type: raw.type ?? raw.Type ?? '',
    typeLabel: raw.typeLabel ?? raw.TypeLabel ?? '',
    description: raw.description ?? raw.Description ?? '',
    status: raw.status ?? raw.Status ?? 'open',
    statusLabel: raw.statusLabel ?? raw.StatusLabel ?? 'Open',
    resolutionNotes: raw.resolutionNotes ?? raw.ResolutionNotes ?? null,
    resolvedByName: raw.resolvedByName ?? raw.ResolvedByName ?? null,
    resolvedAt: raw.resolvedAt ?? raw.ResolvedAt ?? null,
    createdAt: raw.createdAt ?? raw.CreatedAt ?? null,
  }
}

export function fetchDisputesAdmin({ status } = {}) {
  const params = new URLSearchParams()
  if (status) params.set('status', status)
  const query = params.toString() ? `?${params.toString()}` : ''
  return apiGet(`/api/disputes-admin${query}`).then((raw) => ({
    items: (raw.items ?? raw.Items ?? []).map(normalizeItem),
    canManage: raw.canManage ?? raw.CanManage ?? false,
    statusFilter: raw.statusFilter ?? raw.StatusFilter ?? '',
  }))
}

export async function updateDispute(id, payload) {
  const raw = await apiPut(`/api/disputes-admin/${id}`, payload)
  return { message: raw.message ?? raw.Message ?? 'Dispute updated.' }
}
