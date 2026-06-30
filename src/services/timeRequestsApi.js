import { apiDelete, apiGet, apiPost } from './apiClient'

function normalizeRequest(raw) {
  return {
    id: raw.id ?? raw.Id,
    requestDate: raw.requestDate ?? raw.RequestDate ?? '',
    requestDay: raw.requestDay ?? raw.RequestDay ?? '',
    punchIn: raw.punchIn ?? raw.PunchIn ?? '',
    punchOut: raw.punchOut ?? raw.PunchOut ?? '',
    timeRange: raw.timeRange ?? raw.TimeRange ?? '',
    entryType: raw.entryType ?? raw.EntryType ?? 'work',
    entryTypeLabel: raw.entryTypeLabel ?? raw.EntryTypeLabel ?? '',
    entryTypeBadge: raw.entryTypeBadge ?? raw.EntryTypeBadge ?? 'badge-gray',
    durationMinutes: raw.durationMinutes ?? raw.DurationMinutes ?? 0,
    durationLabel: raw.durationLabel ?? raw.DurationLabel ?? '',
    reason: raw.reason ?? raw.Reason ?? '',
    status: raw.status ?? raw.Status ?? 'pending',
    reviewedByName: raw.reviewedByName ?? raw.ReviewedByName ?? null,
    reviewNote: raw.reviewNote ?? raw.ReviewNote ?? null,
    submittedAt: raw.submittedAt ?? raw.SubmittedAt ?? '',
    canCancel: raw.canCancel ?? raw.CanCancel ?? false,
  }
}

export function fetchMyTimeRequests() {
  return apiGet('/api/time-requests').then((raw) => ({
    requests: (raw.requests ?? raw.Requests ?? []).map(normalizeRequest),
    totalCount: raw.totalCount ?? raw.TotalCount ?? 0,
  }))
}

export async function submitTimeRequest(payload) {
  const raw = await apiPost('/api/time-requests', payload)
  return { message: raw.message ?? raw.Message ?? 'Request submitted.' }
}

export async function cancelTimeRequest(id) {
  const raw = await apiDelete(`/api/time-requests/${id}`)
  return { message: raw.message ?? raw.Message ?? 'Request cancelled.' }
}
