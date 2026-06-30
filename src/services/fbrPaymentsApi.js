import { apiDelete, apiGet, apiPost, apiPut } from './apiClient'

function normalizePayment(raw) {
  return {
    id: raw.id ?? raw.Id,
    paymentDate: raw.paymentDate ?? raw.PaymentDate,
    periodMonth: raw.periodMonth ?? raw.PeriodMonth,
    periodYear: raw.periodYear ?? raw.PeriodYear,
    periodLabel: raw.periodLabel ?? raw.PeriodLabel ?? '',
    amount: raw.amount ?? raw.Amount ?? 0,
    paymentRef: raw.paymentRef ?? raw.PaymentRef ?? null,
    bankName: raw.bankName ?? raw.BankName ?? null,
    notes: raw.notes ?? raw.Notes ?? null,
    status: raw.status ?? raw.Status ?? 'paid',
    addedByName: raw.addedByName ?? raw.AddedByName ?? null,
  }
}

function normalizeMonth(raw) {
  return {
    month: raw.month ?? raw.Month,
    monthLabel: raw.monthLabel ?? raw.MonthLabel ?? '',
    payrollTax: raw.payrollTax ?? raw.PayrollTax ?? 0,
    fbrPaid: raw.fbrPaid ?? raw.FbrPaid ?? 0,
    status: raw.status ?? raw.Status ?? null,
    cardClass: raw.cardClass ?? raw.CardClass ?? 'none',
    difference: raw.difference ?? raw.Difference ?? 0,
    hasRecord: raw.hasRecord ?? raw.HasRecord ?? false,
  }
}

export function fetchFbrPaymentsPage({ year, month } = {}) {
  const params = new URLSearchParams()
  if (year) params.set('year', String(year))
  if (month) params.set('month', String(month))
  const query = params.toString() ? `?${params.toString()}` : ''
  return apiGet(`/api/fbr-payments${query}`).then((raw) => ({
    filterYear: raw.filterYear ?? raw.FilterYear,
    filterMonth: raw.filterMonth ?? raw.FilterMonth ?? 0,
    summary: {
      totalPaid: raw.summary?.totalPaid ?? raw.Summary?.TotalPaid ?? 0,
      totalRecorded: raw.summary?.totalRecorded ?? raw.Summary?.TotalRecorded ?? 0,
      payrollTaxTotal: raw.summary?.payrollTaxTotal ?? raw.Summary?.PayrollTaxTotal ?? 0,
      balance: raw.summary?.balance ?? raw.Summary?.Balance ?? 0,
    },
    monthlyOverview: (raw.monthlyOverview ?? raw.MonthlyOverview ?? []).map(normalizeMonth),
    payments: (raw.payments ?? raw.Payments ?? []).map(normalizePayment),
    canManage: raw.canManage ?? raw.CanManage ?? false,
  }))
}

export async function createFbrPayment(payload) {
  const raw = await apiPost('/api/fbr-payments', payload)
  return { message: raw.message ?? raw.Message ?? 'FBR tax payment recorded successfully.' }
}

export async function updateFbrPayment(id, payload) {
  const raw = await apiPut(`/api/fbr-payments/${id}`, payload)
  return { message: raw.message ?? raw.Message ?? 'Payment record updated.' }
}

export async function deleteFbrPayment(id) {
  const raw = await apiDelete(`/api/fbr-payments/${id}`)
  return { message: raw.message ?? raw.Message ?? 'Payment record deleted.' }
}
