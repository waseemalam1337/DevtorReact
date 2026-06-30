import { apiGet } from './apiClient'

function normalizeYearOption(raw) {
  return {
    year: raw.year ?? raw.Year,
    label: raw.label ?? raw.Label ?? '',
  }
}

function normalizeEmployee(raw) {
  return {
    id: raw.id ?? raw.Id,
    name: raw.name ?? raw.Name ?? '',
    employeeCode: raw.employeeCode ?? raw.EmployeeCode ?? null,
    designation: raw.designation ?? raw.Designation ?? null,
  }
}

function normalizePayrollRow(raw) {
  return {
    month: raw.month ?? raw.Month,
    year: raw.year ?? raw.Year,
    monthLabel: raw.monthLabel ?? raw.MonthLabel ?? '',
    grossSalary: raw.grossSalary ?? raw.GrossSalary ?? 0,
    incentiveAmount: raw.incentiveAmount ?? raw.IncentiveAmount ?? 0,
    incentiveNote: raw.incentiveNote ?? raw.IncentiveNote ?? null,
    taxableIncome: raw.taxableIncome ?? raw.TaxableIncome ?? 0,
    incomeTax: raw.incomeTax ?? raw.IncomeTax ?? 0,
    providentFund: raw.providentFund ?? raw.ProvidentFund ?? 0,
    status: raw.status ?? raw.Status ?? '',
  }
}

function normalizeFbrRow(raw) {
  return {
    periodMonth: raw.periodMonth ?? raw.PeriodMonth,
    periodYear: raw.periodYear ?? raw.PeriodYear,
    periodLabel: raw.periodLabel ?? raw.PeriodLabel ?? '',
    paymentDate: raw.paymentDate ?? raw.PaymentDate ?? '',
    paymentRef: raw.paymentRef ?? raw.PaymentRef ?? null,
    bankName: raw.bankName ?? raw.BankName ?? null,
    employeeTax: raw.employeeTax ?? raw.EmployeeTax ?? 0,
    status: raw.status ?? raw.Status ?? 'paid',
    notes: raw.notes ?? raw.Notes ?? null,
  }
}

function normalizeCertificate(raw) {
  if (!raw) return null
  return {
    employeeId: raw.employeeId ?? raw.EmployeeId,
    certificateNo: raw.certificateNo ?? raw.CertificateNo ?? '',
    fiscalYearLabel: raw.fiscalYearLabel ?? raw.FiscalYearLabel ?? '',
    taxPeriodLabel: raw.taxPeriodLabel ?? raw.TaxPeriodLabel ?? '',
    issueDate: raw.issueDate ?? raw.IssueDate ?? '',
    generatedAt: raw.generatedAt ?? raw.GeneratedAt ?? '',
    employer: {
      companyName: raw.employer?.companyName ?? raw.Employer?.CompanyName ?? '',
      address: raw.employer?.address ?? raw.Employer?.Address ?? null,
      ntn: raw.employer?.ntn ?? raw.Employer?.Ntn ?? null,
    },
    employee: {
      name: raw.employee?.name ?? raw.Employee?.Name ?? '',
      employeeCode: raw.employee?.employeeCode ?? raw.Employee?.EmployeeCode ?? null,
      designation: raw.employee?.designation ?? raw.Employee?.Designation ?? null,
      department: raw.employee?.department ?? raw.Employee?.Department ?? null,
      cnic: raw.employee?.cnic ?? raw.Employee?.Cnic ?? null,
    },
    summary: {
      annualGross: raw.summary?.annualGross ?? raw.Summary?.AnnualGross ?? 0,
      annualTax: raw.summary?.annualTax ?? raw.Summary?.AnnualTax ?? 0,
      annualPf: raw.summary?.annualPf ?? raw.Summary?.AnnualPf ?? 0,
      annualNet: raw.summary?.annualNet ?? raw.Summary?.AnnualNet ?? 0,
      monthCount: raw.summary?.monthCount ?? raw.Summary?.MonthCount ?? 0,
      totalIncentive: raw.summary?.totalIncentive ?? raw.Summary?.TotalIncentive ?? 0,
    },
    payrollRows: (raw.payrollRows ?? raw.PayrollRows ?? []).map(normalizePayrollRow),
    fbrRows: (raw.fbrRows ?? raw.FbrRows ?? []).map(normalizeFbrRow),
  }
}

export function fetchTaxCertificatePage({ year, employeeId, my = false } = {}) {
  const params = new URLSearchParams()
  if (year) params.set('year', String(year))
  if (employeeId) params.set('employeeId', String(employeeId))
  if (my) params.set('my', 'true')
  const query = params.toString() ? `?${params.toString()}` : ''
  return apiGet(`/api/tax-certificate${query}`).then((raw) => ({
    filterYear: raw.filterYear ?? raw.FilterYear,
    myMode: raw.myMode ?? raw.MyMode ?? false,
    canSelectEmployee: raw.canSelectEmployee ?? raw.CanSelectEmployee ?? false,
    yearOptions: (raw.yearOptions ?? raw.YearOptions ?? []).map(normalizeYearOption),
    employees: (raw.employees ?? raw.Employees ?? []).map(normalizeEmployee),
    certificate: normalizeCertificate(raw.certificate ?? raw.Certificate),
  }))
}
