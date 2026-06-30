import { apiGet, apiPost } from './apiClient'

function normalizeItem(raw) {
  return {
    id: raw.id ?? raw.Id,
    disputeDate: raw.disputeDate ?? raw.DisputeDate ?? '',
    type: raw.type ?? raw.Type ?? 'other',
    typeLabel: raw.typeLabel ?? raw.TypeLabel ?? '',
    description: raw.description ?? raw.Description ?? '',
    status: raw.status ?? raw.Status ?? 'open',
    statusLabel: raw.statusLabel ?? raw.StatusLabel ?? 'Open',
    resolutionNotes: raw.resolutionNotes ?? raw.ResolutionNotes ?? null,
    resolvedByName: raw.resolvedByName ?? raw.ResolvedByName ?? null,
    createdAt: raw.createdAt ?? raw.CreatedAt ?? null,
  }
}

export function fetchMyDisputes() {
  return apiGet('/api/my-disputes').then((raw) => ({
    items: (raw.items ?? raw.Items ?? []).map(normalizeItem),
  }))
}

export async function submitDispute(payload) {
  const raw = await apiPost('/api/my-disputes', payload)
  return { message: raw.message ?? raw.Message ?? 'Dispute submitted.' }
}
