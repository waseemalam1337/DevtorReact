import { apiGet } from './apiClient'

function normalizeCurrent(raw) {
  if (!raw) return null
  return {
    id: raw.id ?? raw.Id,
    month: raw.month ?? raw.Month,
    year: raw.year ?? raw.Year,
    periodLabel: raw.periodLabel ?? raw.PeriodLabel ?? '',
    basicSalary: raw.basicSalary ?? raw.BasicSalary ?? 0,
    houseRentAllowance: raw.houseRentAllowance ?? raw.HouseRentAllowance ?? 0,
    medicalAllowance: raw.medicalAllowance ?? raw.MedicalAllowance ?? 0,
    transportAllowance: raw.transportAllowance ?? raw.TransportAllowance ?? 0,
    otherAllowance: raw.otherAllowance ?? raw.OtherAllowance ?? 0,
    grossSalary: raw.grossSalary ?? raw.GrossSalary ?? 0,
    presentDays: raw.presentDays ?? raw.PresentDays ?? 0,
    deductionAbsent: raw.deductionAbsent ?? raw.DeductionAbsent ?? 0,
    deductionTardy: raw.deductionTardy ?? raw.DeductionTardy ?? 0,
    tardyCount: raw.tardyCount ?? raw.TardyCount ?? 0,
    deductionLeaveEarly: raw.deductionLeaveEarly ?? raw.DeductionLeaveEarly ?? 0,
    leaveEarlyCount: raw.leaveEarlyCount ?? raw.LeaveEarlyCount ?? 0,
    incomeTax: raw.incomeTax ?? raw.IncomeTax ?? 0,
    providentFund: raw.providentFund ?? raw.ProvidentFund ?? 0,
    incentiveAmount: raw.incentiveAmount ?? raw.IncentiveAmount ?? 0,
    incentiveNote: raw.incentiveNote ?? raw.IncentiveNote ?? null,
    netSalary: raw.netSalary ?? raw.NetSalary ?? 0,
    status: raw.status ?? raw.Status ?? 'generated',
  }
}

function normalizeHistoryItem(raw) {
  return {
    id: raw.id ?? raw.Id,
    month: raw.month ?? raw.Month,
    year: raw.year ?? raw.Year,
    periodLabel: raw.periodLabel ?? raw.PeriodLabel ?? '',
    grossSalary: raw.grossSalary ?? raw.GrossSalary ?? 0,
    incomeTax: raw.incomeTax ?? raw.IncomeTax ?? 0,
    netSalary: raw.netSalary ?? raw.NetSalary ?? 0,
    status: raw.status ?? raw.Status ?? 'generated',
  }
}

function normalizeDetail(raw) {
  const company = raw.company ?? raw.Company ?? {}
  const employee = raw.employee ?? raw.Employee ?? {}
  const amounts = raw.amounts ?? raw.Amounts ?? {}
  const attendance = raw.attendance ?? raw.Attendance ?? {}

  return {
    id: raw.id ?? raw.Id,
    month: raw.month ?? raw.Month,
    year: raw.year ?? raw.Year,
    periodLabel: raw.periodLabel ?? raw.PeriodLabel ?? '',
    status: raw.status ?? raw.Status ?? 'generated',
    pfRate: raw.pfRate ?? raw.PfRate ?? 0,
    totalDeductions: raw.totalDeductions ?? raw.TotalDeductions ?? 0,
    company: {
      name: company.name ?? company.Name ?? '',
      address: company.address ?? company.Address ?? null,
      phone: company.phone ?? company.Phone ?? null,
      email: company.email ?? company.Email ?? null,
      logo: company.logo ?? company.Logo ?? null,
    },
    employee: {
      name: employee.name ?? employee.Name ?? '',
      employeeCode: employee.employeeCode ?? employee.EmployeeCode ?? null,
      designation: employee.designation ?? employee.Designation ?? null,
      departmentName: employee.departmentName ?? employee.DepartmentName ?? null,
      cnic: employee.cnic ?? employee.Cnic ?? null,
      phone: employee.phone ?? employee.Phone ?? null,
      email: employee.email ?? employee.Email ?? null,
      dateOfJoining: employee.dateOfJoining ?? employee.DateOfJoining ?? null,
      bankName: employee.bankName ?? employee.BankName ?? null,
      bankAccountNo: employee.bankAccountNo ?? employee.BankAccountNo ?? null,
      bankIban: employee.bankIban ?? employee.BankIban ?? null,
    },
    amounts: {
      basicSalary: amounts.basicSalary ?? amounts.BasicSalary ?? 0,
      houseRentAllowance: amounts.houseRentAllowance ?? amounts.HouseRentAllowance ?? 0,
      medicalAllowance: amounts.medicalAllowance ?? amounts.MedicalAllowance ?? 0,
      transportAllowance: amounts.transportAllowance ?? amounts.TransportAllowance ?? 0,
      otherAllowance: amounts.otherAllowance ?? amounts.OtherAllowance ?? 0,
      overtimeAmount: amounts.overtimeAmount ?? amounts.OvertimeAmount ?? 0,
      grossSalary: amounts.grossSalary ?? amounts.GrossSalary ?? 0,
      deductionAbsent: amounts.deductionAbsent ?? amounts.DeductionAbsent ?? 0,
      deductionTardy: amounts.deductionTardy ?? amounts.DeductionTardy ?? 0,
      tardyCount: amounts.tardyCount ?? amounts.TardyCount ?? 0,
      deductionLeaveEarly: amounts.deductionLeaveEarly ?? amounts.DeductionLeaveEarly ?? 0,
      leaveEarlyCount: amounts.leaveEarlyCount ?? amounts.LeaveEarlyCount ?? 0,
      incomeTax: amounts.incomeTax ?? amounts.IncomeTax ?? 0,
      providentFund: amounts.providentFund ?? amounts.ProvidentFund ?? 0,
      deductionOther: amounts.deductionOther ?? amounts.DeductionOther ?? 0,
      incentiveAmount: amounts.incentiveAmount ?? amounts.IncentiveAmount ?? 0,
      incentiveNote: amounts.incentiveNote ?? amounts.IncentiveNote ?? null,
      netSalary: amounts.netSalary ?? amounts.NetSalary ?? 0,
    },
    attendance: {
      presentDays: attendance.presentDays ?? attendance.PresentDays ?? 0,
      absentDays: attendance.absentDays ?? attendance.AbsentDays ?? 0,
      leaveDays: attendance.leaveDays ?? attendance.LeaveDays ?? 0,
    },
  }
}

export function fetchMyPayslip(month, year) {
  const params = new URLSearchParams()
  if (month) params.set('month', String(month))
  if (year) params.set('year', String(year))
  const query = params.toString()

  return apiGet(`/api/my-payslip${query ? `?${query}` : ''}`).then((raw) => ({
    month: raw.month ?? raw.Month,
    year: raw.year ?? raw.Year,
    periodLabel: raw.periodLabel ?? raw.PeriodLabel ?? '',
    pfRate: raw.pfRate ?? raw.PfRate ?? 0,
    current: normalizeCurrent(raw.current ?? raw.Current),
    history: (raw.history ?? raw.History ?? []).map(normalizeHistoryItem),
  }))
}

export function fetchPayslipDetail(id) {
  return apiGet(`/api/my-payslip/${id}`).then(normalizeDetail)
}

export function openPayslipPrint(id) {
  window.open(`/payslip/${id}`, '_blank', 'noopener,noreferrer')
}
