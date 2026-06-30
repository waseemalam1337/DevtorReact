import { apiDelete, apiGet, apiPost, apiPut } from './apiClient'

function normalizeHoliday(raw) {
  return {
    id: raw.id ?? raw.Id,
    holidayDate: raw.holidayDate ?? raw.HolidayDate ?? '',
    dayLabel: raw.dayLabel ?? raw.DayLabel ?? '',
    dayNumber: raw.dayNumber ?? raw.DayNumber ?? 0,
    name: raw.name ?? raw.Name ?? '',
    description: raw.description ?? raw.Description ?? null,
    isOptional: raw.isOptional ?? raw.IsOptional ?? false,
  }
}

function normalizeMonthGroup(raw) {
  return {
    month: raw.month ?? raw.Month,
    monthLabel: raw.monthLabel ?? raw.MonthLabel ?? '',
    holidays: (raw.holidays ?? raw.Holidays ?? []).map(normalizeHoliday),
  }
}

function normalizeOverride(raw) {
  return {
    id: raw.id ?? raw.Id,
    overrideDate: raw.overrideDate ?? raw.OverrideDate ?? '',
    dayLabel: raw.dayLabel ?? raw.DayLabel ?? '',
    dateLabel: raw.dateLabel ?? raw.DateLabel ?? '',
    isWorking: raw.isWorking ?? raw.IsWorking ?? false,
    reason: raw.reason ?? raw.Reason ?? null,
    createdByName: raw.createdByName ?? raw.CreatedByName ?? null,
  }
}

export function fetchHolidaysPage(year) {
  const params = new URLSearchParams()
  if (year) params.set('year', String(year))
  const query = params.toString() ? `?${params.toString()}` : ''
  return apiGet(`/api/holidays${query}`).then((raw) => ({
    filterYear: raw.filterYear ?? raw.FilterYear,
    canManage: raw.canManage ?? raw.CanManage ?? false,
    summary: {
      total: raw.summary?.total ?? raw.Summary?.Total ?? 0,
      mandatory: raw.summary?.mandatory ?? raw.Summary?.Mandatory ?? 0,
      optional: raw.summary?.optional ?? raw.Summary?.Optional ?? 0,
      remaining: raw.summary?.remaining ?? raw.Summary?.Remaining ?? 0,
    },
    holidaysByMonth: (raw.holidaysByMonth ?? raw.HolidaysByMonth ?? []).map(normalizeMonthGroup),
    overrides: (raw.overrides ?? raw.Overrides ?? []).map(normalizeOverride),
  }))
}

export async function createHoliday(payload) {
  const raw = await apiPost('/api/holidays', payload)
  return { message: raw.message ?? raw.Message ?? 'Holiday added.' }
}

export async function updateHoliday(id, payload) {
  const raw = await apiPut(`/api/holidays/${id}`, payload)
  return { message: raw.message ?? raw.Message ?? 'Holiday updated.' }
}

export async function deleteHoliday(id) {
  const raw = await apiDelete(`/api/holidays/${id}`)
  return { message: raw.message ?? raw.Message ?? 'Holiday removed.' }
}

export async function saveWorkingDayOverride(payload) {
  const raw = await apiPost('/api/holidays/overrides', payload)
  return { message: raw.message ?? raw.Message ?? 'Override saved.' }
}

export async function deleteWorkingDayOverride(id) {
  const raw = await apiDelete(`/api/holidays/overrides/${id}`)
  return { message: raw.message ?? raw.Message ?? 'Override removed.' }
}

export function getYearOptions() {
  const current = new Date().getFullYear()
  return Array.from({ length: 4 }, (_, i) => current + 1 - i)
}
