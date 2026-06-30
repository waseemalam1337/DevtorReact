import { apiDelete, apiGet, apiPost, apiPostForm } from './apiClient'
import { API_BASE_URL } from '../config/api'
import { getAuthTokens } from '../utils/authStorage'

function normalizeSlab(raw) {
  return {
    id: raw.id ?? raw.Id,
    minIncome: raw.minIncome ?? raw.MinIncome ?? 0,
    maxIncome: raw.maxIncome ?? raw.MaxIncome ?? null,
    fixedTax: raw.fixedTax ?? raw.FixedTax ?? 0,
    rate: raw.rate ?? raw.Rate ?? 0,
    fiscalYear: raw.fiscalYear ?? raw.FiscalYear ?? '',
    displayRate: raw.displayRate ?? raw.DisplayRate ?? 0,
  }
}

export function fetchTaxSlabsPage(fiscalYear) {
  const params = new URLSearchParams()
  if (fiscalYear) params.set('fiscalYear', fiscalYear)
  const query = params.toString() ? `?${params.toString()}` : ''
  return apiGet(`/api/tax-slabs${query}`).then((raw) => ({
    tableReady: raw.tableReady ?? raw.TableReady ?? true,
    selectedFiscalYear: raw.selectedFiscalYear ?? raw.SelectedFiscalYear ?? '2024-25',
    rateIsDecimal: raw.rateIsDecimal ?? raw.RateIsDecimal ?? false,
    canManage: raw.canManage ?? raw.CanManage ?? false,
    fiscalYears: raw.fiscalYears ?? raw.FiscalYears ?? [],
    slabs: (raw.slabs ?? raw.Slabs ?? []).map(normalizeSlab),
  }))
}

export async function addTaxSlab(payload) {
  const raw = await apiPost('/api/tax-slabs', payload)
  return { message: raw.message ?? raw.Message ?? 'Slab added.' }
}

export async function uploadTaxSlabsCsv(fiscalYear, file) {
  const formData = new FormData()
  formData.append('fiscalYear', fiscalYear)
  formData.append('csv', file)
  const raw = await apiPostForm('/api/tax-slabs/upload', formData)
  return {
    message: raw.message ?? raw.Message ?? 'CSV uploaded.',
    count: raw.count ?? raw.Count ?? 0,
  }
}

export async function deleteTaxSlab(id) {
  const raw = await apiDelete(`/api/tax-slabs/${id}`)
  return { message: raw.message ?? raw.Message ?? 'Slab deleted.' }
}

export async function deleteTaxSlabsFiscalYear(fiscalYear) {
  const encoded = encodeURIComponent(fiscalYear)
  const raw = await apiDelete(`/api/tax-slabs/fiscal-year/${encoded}`)
  return { message: raw.message ?? raw.Message ?? 'Fiscal year deleted.' }
}

export async function downloadTaxSlabsSampleCsv() {
  const tokens = getAuthTokens()
  if (!tokens?.token || !tokens?.identityToken) {
    throw new Error('Not authenticated.')
  }

  const response = await fetch(`${API_BASE_URL}/api/tax-slabs/sample-csv`, {
    headers: {
      Authorization: `Bearer ${tokens.token}`,
      'X-Identity-Token': tokens.identityToken,
    },
  })

  if (!response.ok) {
    throw new Error('Failed to download sample CSV.')
  }

  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'tax_slabs_sample.csv'
  link.click()
  URL.revokeObjectURL(url)
}

function defaultFiscalYearLabel() {
  const year = new Date().getFullYear()
  const short = String(year + 1).slice(-2)
  return `${year}-${short}`
}

export { defaultFiscalYearLabel }
