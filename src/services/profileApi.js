import { apiGet, apiPost, apiPut } from './apiClient'

function normalizeUser(raw) {
  return {
    id: raw.id ?? raw.Id,
    name: raw.name ?? raw.Name ?? '',
    email: raw.email ?? raw.Email ?? '',
    role: raw.role ?? raw.Role ?? '',
    phone: raw.phone ?? raw.Phone ?? null,
    cnic: raw.cnic ?? raw.Cnic ?? null,
    address: raw.address ?? raw.Address ?? null,
    dateOfBirth: raw.dateOfBirth ?? raw.DateOfBirth ?? null,
    dateOfBirthRaw: raw.dateOfBirthRaw ?? raw.DateOfBirthRaw ?? null,
    dateOfJoining: raw.dateOfJoining ?? raw.DateOfJoining ?? null,
    designation: raw.designation ?? raw.Designation ?? null,
    departmentName: raw.departmentName ?? raw.DepartmentName ?? null,
    reportsToName: raw.reportsToName ?? raw.ReportsToName ?? null,
    companyName: raw.companyName ?? raw.CompanyName ?? null,
    companyLogo: raw.companyLogo ?? raw.CompanyLogo ?? null,
    companyIndustry: raw.companyIndustry ?? raw.CompanyIndustry ?? null,
    basicSalary: raw.basicSalary ?? raw.BasicSalary ?? null,
    grossSalary: raw.grossSalary ?? raw.GrossSalary ?? null,
    bankName: raw.bankName ?? raw.BankName ?? null,
    bankAccountNo: raw.bankAccountNo ?? raw.BankAccountNo ?? null,
    bankIban: raw.bankIban ?? raw.BankIban ?? null,
    bankBranch: raw.bankBranch ?? raw.BankBranch ?? null,
    annualLeaveQuota: raw.annualLeaveQuota ?? raw.AnnualLeaveQuota ?? 0,
    sickLeaveQuota: raw.sickLeaveQuota ?? raw.SickLeaveQuota ?? 0,
  }
}

function normalizeAudit(raw) {
  return {
    id: raw.id ?? raw.Id,
    createdAt: raw.createdAt ?? raw.CreatedAt ?? '',
    action: raw.action ?? raw.Action ?? '',
    fieldName: raw.fieldName ?? raw.FieldName ?? null,
    oldValue: raw.oldValue ?? raw.OldValue ?? null,
    newValue: raw.newValue ?? raw.NewValue ?? null,
    changedByName: raw.changedByName ?? raw.ChangedByName ?? '',
  }
}

export function fetchProfilePage() {
  return apiGet('/api/profile').then((raw) => ({
    user: normalizeUser(raw.user ?? raw.User ?? {}),
    stats: {
      daysPresentThisMonth: raw.stats?.daysPresentThisMonth ?? raw.Stats?.DaysPresentThisMonth ?? 0,
      pendingLeaves: raw.stats?.pendingLeaves ?? raw.Stats?.PendingLeaves ?? 0,
      openDisputes: raw.stats?.openDisputes ?? raw.Stats?.OpenDisputes ?? 0,
    },
    leaveBalance: {
      annualQuota: raw.leaveBalance?.annualQuota ?? raw.LeaveBalance?.AnnualQuota ?? 0,
      annualUsed: raw.leaveBalance?.annualUsed ?? raw.LeaveBalance?.AnnualUsed ?? 0,
      annualRemaining: raw.leaveBalance?.annualRemaining ?? raw.LeaveBalance?.AnnualRemaining ?? 0,
      sickQuota: raw.leaveBalance?.sickQuota ?? raw.LeaveBalance?.SickQuota ?? 0,
      sickUsed: raw.leaveBalance?.sickUsed ?? raw.LeaveBalance?.SickUsed ?? 0,
      sickRemaining: raw.leaveBalance?.sickRemaining ?? raw.LeaveBalance?.SickRemaining ?? 0,
    },
    canEditProfile: raw.canEditProfile ?? raw.CanEditProfile ?? false,
    auditHistory: (raw.auditHistory ?? raw.AuditHistory ?? []).map(normalizeAudit),
  }))
}

export async function updateProfile(payload) {
  const raw = await apiPut('/api/profile', payload)
  return {
    message: raw.message ?? raw.Message ?? 'Profile updated.',
    user: raw.user ? normalizeUser(raw.user) : null,
  }
}

export async function changePassword(payload) {
  const raw = await apiPost('/api/profile/change-password', payload)
  return { message: raw.message ?? raw.Message ?? 'Password changed.' }
}
