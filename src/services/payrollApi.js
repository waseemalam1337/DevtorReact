import { API_BASE_URL } from '../config/api'
import { apiDelete, apiGet, apiPost, apiPut } from './apiClient'
import { getAuthTokens } from '../utils/authStorage'

function normalizeEmployee(raw) {
  return {
    id: raw.id ?? raw.Id,
    name: raw.name ?? raw.Name ?? '',
    employeeCode: raw.employeeCode ?? raw.EmployeeCode ?? null,
    departmentName: raw.departmentName ?? raw.DepartmentName ?? null,
    basicSalary: raw.basicSalary ?? raw.BasicSalary ?? 0,
    attendanceMandatory: raw.attendanceMandatory ?? raw.AttendanceMandatory ?? true,
    hasPayroll: raw.hasPayroll ?? raw.HasPayroll ?? false,
    payrollStatus: raw.payrollStatus ?? raw.PayrollStatus ?? null,
    isPaid: raw.isPaid ?? raw.IsPaid ?? false,
  }
}

function normalizePayrollRow(raw) {
  return {
    id: raw.id ?? raw.Id,
    userId: raw.userId ?? raw.UserId,
    employeeName: raw.employeeName ?? raw.EmployeeName ?? '',
    employeeCode: raw.employeeCode ?? raw.EmployeeCode ?? null,
    designation: raw.designation ?? raw.Designation ?? null,
    departmentName: raw.departmentName ?? raw.DepartmentName ?? null,
    bankName: raw.bankName ?? raw.BankName ?? null,
    bankAccountNo: raw.bankAccountNo ?? raw.BankAccountNo ?? null,
    bankIban: raw.bankIban ?? raw.BankIban ?? null,
    grossSalary: raw.grossSalary ?? raw.GrossSalary ?? 0,
    presentDays: raw.presentDays ?? raw.PresentDays ?? 0,
    absentDays: raw.absentDays ?? raw.AbsentDays ?? 0,
    leaveDays: raw.leaveDays ?? raw.LeaveDays ?? 0,
    tardyCount: raw.tardyCount ?? raw.TardyCount ?? 0,
    leaveEarlyCount: raw.leaveEarlyCount ?? raw.LeaveEarlyCount ?? 0,
    deductionAbsent: raw.deductionAbsent ?? raw.DeductionAbsent ?? 0,
    deductionTardy: raw.deductionTardy ?? raw.DeductionTardy ?? 0,
    deductionLeaveEarly: raw.deductionLeaveEarly ?? raw.DeductionLeaveEarly ?? 0,
    incomeTax: raw.incomeTax ?? raw.IncomeTax ?? 0,
    providentFund: raw.providentFund ?? raw.ProvidentFund ?? 0,
    incentiveAmount: raw.incentiveAmount ?? raw.IncentiveAmount ?? 0,
    incentiveNote: raw.incentiveNote ?? raw.IncentiveNote ?? null,
    netSalary: raw.netSalary ?? raw.NetSalary ?? 0,
    status: raw.status ?? raw.Status ?? 'generated',
    paymentDate: raw.paymentDate ?? raw.PaymentDate ?? null,
  }
}

function normalizeIncentive(raw) {
  return {
    id: raw.id ?? raw.Id,
    userId: raw.userId ?? raw.UserId ?? null,
    employeeLabel: raw.employeeLabel ?? raw.EmployeeLabel ?? '',
    amount: raw.amount ?? raw.Amount ?? 0,
    note: raw.note ?? raw.Note ?? null,
    isTaxable: raw.isTaxable ?? raw.IsTaxable ?? false,
    createdAt: raw.createdAt ?? raw.CreatedAt ?? null,
  }
}

export function fetchPayrollPage({ month, year } = {}) {
  const params = new URLSearchParams()
  if (month) params.set('month', String(month))
  if (year) params.set('year', String(year))
  const query = params.toString() ? `?${params.toString()}` : ''
  return apiGet(`/api/payroll${query}`).then((raw) => ({
    month: raw.month ?? raw.Month,
    year: raw.year ?? raw.Year,
    periodLabel: raw.periodLabel ?? raw.PeriodLabel ?? '',
    summary: {
      totalRecords: raw.summary?.totalRecords ?? raw.Summary?.TotalRecords ?? 0,
      totalGross: raw.summary?.totalGross ?? raw.Summary?.TotalGross ?? 0,
      totalTax: raw.summary?.totalTax ?? raw.Summary?.TotalTax ?? 0,
      totalPf: raw.summary?.totalPf ?? raw.Summary?.TotalPf ?? 0,
      totalNet: raw.summary?.totalNet ?? raw.Summary?.TotalNet ?? 0,
      countPaid: raw.summary?.countPaid ?? raw.Summary?.CountPaid ?? 0,
      countPending: raw.summary?.countPending ?? raw.Summary?.CountPending ?? 0,
    },
    canGenerate: raw.canGenerate ?? raw.CanGenerate ?? false,
    canMarkPaid: raw.canMarkPaid ?? raw.CanMarkPaid ?? false,
    canExport: raw.canExport ?? raw.CanExport ?? false,
    canViewPayslip: raw.canViewPayslip ?? raw.CanViewPayslip ?? false,
    employees: (raw.employees ?? raw.Employees ?? []).map(normalizeEmployee),
    payrolls: (raw.payrolls ?? raw.Payrolls ?? []).map(normalizePayrollRow),
    incentives: (raw.incentives ?? raw.Incentives ?? []).map(normalizeIncentive),
  }))
}

export async function generatePayroll(payload) {
  const raw = await apiPost('/api/payroll/generate', payload)
  return { message: raw.message ?? raw.Message ?? 'Payroll generated.' }
}

export async function markPayrollPaid(id) {
  const raw = await apiPost(`/api/payroll/${id}/mark-paid`, {})
  return { message: raw.message ?? raw.Message ?? 'Marked as paid.' }
}

export async function markAllPayrollPaid(month, year) {
  const raw = await apiPost('/api/payroll/mark-all-paid', { month, year, employeeIds: [] })
  return { message: raw.message ?? raw.Message ?? 'All payrolls marked as paid.' }
}

export async function addPayrollIncentive(payload) {
  const raw = await apiPost('/api/payroll/incentives', payload)
  return { message: raw.message ?? raw.Message ?? 'Incentive added.' }
}

export async function updatePayrollIncentive(id, payload) {
  const raw = await apiPut(`/api/payroll/incentives/${id}`, payload)
  return { message: raw.message ?? raw.Message ?? 'Incentive updated.' }
}

export async function deletePayrollIncentive(id, month, year) {
  const raw = await apiDelete(`/api/payroll/incentives/${id}?month=${month}&year=${year}`)
  return { message: raw.message ?? raw.Message ?? 'Incentive removed.' }
}

export async function downloadPayrollCsv(month, year) {
  const tokens = getAuthTokens()
  if (!tokens?.token || !tokens?.identityToken) throw new Error('Not authenticated.')

  const response = await fetch(`${API_BASE_URL}/api/payroll/export?month=${month}&year=${year}`, {
    headers: {
      Authorization: `Bearer ${tokens.token}`,
      'X-Identity-Token': tokens.identityToken,
    },
  })

  if (!response.ok) {
    let message = 'Failed to export payroll.'
    try {
      const data = await response.json()
      message = data.error ?? message
    } catch {
      // ignore
    }
    throw new Error(message)
  }

  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `payroll_${month}_${year}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
