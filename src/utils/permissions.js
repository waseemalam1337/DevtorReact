import { hasRole } from './roles'

const MY_WORKSPACE_PAGES = new Set([
  'my_attendance',
  'time_requests',
  'my_leaves',
  'my_disputes',
  'my_payslip',
  'tax_certificate_my',
])

const ADMIN_MODULE_PAGES = new Set([
  'employees',
  'departments',
  'attendance_overview',
  'time_requests_admin',
  'shifts',
  'shift_schedule',
  'leaves_admin',
  'disputes_admin',
  'payroll',
  'fbr_payments',
  'tax_slabs',
  'pf_config',
  'company_policy',
  'holidays',
])

const PAGE_PERMISSION_MAP = {
  employees: ['employees.view'],
  departments: ['departments.view'],
  attendance_overview: ['attendance.view'],
  attendance_calendar: ['attendance.view'],
  time_requests_admin: ['time_requests.view'],
  shifts: ['shifts.view'],
  shift_schedule: ['shifts.schedule'],
  leaves_admin: ['leaves.view'],
  disputes_admin: ['disputes.view'],
  payroll: ['payroll.view'],
  fbr_payments: ['fbr_payments.view'],
  tax_slabs: ['tax_slabs.view'],
  pf_config: ['pf_config.view'],
  company_policy: ['company_policy.view'],
  holidays: ['holidays.view'],
  tax_certificate: ['tax_certificate.view'],
  company_settings: ['company.settings'],
  employee_salary_history: ['salary_history.view', 'employees.view'],
}

export function isFullAccessRole(role) {
  return hasRole(role, 'superadmin', 'companyadmin')
}

export function isFullHierarchyRole(user) {
  if (!user) return false
  if (isFullAccessRole(user.role)) return true
  return canAccess(user, 'employees', 'view')
    || canAccess(user, 'departments', 'view')
}

export function canAccess(user, module, action) {
  if (!user) return false
  if (isFullAccessRole(user.role)) return true
  const key = `${module}.${action}`
  return user.permissions?.[key] === true
}

export function canAccessAny(user, keys) {
  if (!user) return false
  if (isFullAccessRole(user.role)) return true
  return keys.some((key) => user.permissions?.[key] === true)
}

export function canManageModule(user, module) {
  if (!user) return false
  if (isFullAccessRole(user.role)) return true
  const actions = ['manage', 'edit', 'create', 'delete', 'approve', 'generate', 'schedule']
  return actions.some((action) => canAccess(user, module, action))
}

export function showMyWorkspace(user) {
  if (!user) return false
  if (isFullAccessRole(user.role)) return true
  if (user.attendanceMandatory === true) return true
  return canAccessAny(user, [
    'payslips.view',
    'tax_certificate.view',
    'attendance.view',
    'leaves.view',
    'disputes.view',
    'time_requests.view',
  ]) || hasRole(user.role, 'employee')
}

export function canViewPage(user, pageId) {
  if (!user) return false
  if (['dashboard', 'profile', 'logout'].includes(pageId)) return true

  if (MY_WORKSPACE_PAGES.has(pageId)) {
    return showMyWorkspace(user)
  }

  if (pageId === 'attendance_calendar') {
    return canViewMenuItem(user, 'attendance_calendar')
  }

  if (pageId === 'employee_hierarchy') {
    return canViewMenuItem(user, 'employee_hierarchy')
  }

  if (pageId === 'tax_certificate') {
    return canViewMenuItem(user, 'tax_certificate')
  }

  if (pageId === 'tax_certificate_my') {
    return canAccess(user, 'tax_certificate', 'view') || showMyWorkspace(user)
  }

  if (['companies', 'user_management'].includes(pageId)) {
    return hasRole(user.role, 'superadmin')
  }

  if (pageId === 'roles' || pageId === 'role_permissions') {
    return hasRole(user.role, 'superadmin', 'companyadmin')
  }

  if (pageId === 'company_settings') {
    return canAccess(user, 'company', 'settings')
  }

  if (pageId === 'employee_salary_history') {
    return canViewMenuItem(user, 'employee_salary_history')
  }

  if (ADMIN_MODULE_PAGES.has(pageId)) {
    return canViewMenuItem(user, pageId)
  }

  return true
}

export function canViewMenuItem(user, menuId) {
  if (!user) return false
  if (isFullAccessRole(user.role)) return true

  switch (menuId) {
    case 'employees':
      return canAccess(user, 'employees', 'view')
    case 'departments':
      return canAccess(user, 'departments', 'view')
    case 'companies':
    case 'user_management':
      return hasRole(user.role, 'superadmin')
    case 'roles':
    case 'role_permissions':
      return hasRole(user.role, 'superadmin', 'companyadmin')
    case 'company_settings':
      return canAccess(user, 'company', 'settings')
    case 'employee_hierarchy':
      return isFullHierarchyRole(user)
        || showMyWorkspace(user)
    case 'attendance_calendar':
    case 'attendance_overview':
      return canAccess(user, 'attendance', 'view')
    case 'time_requests_admin':
      return canAccess(user, 'time_requests', 'view')
    case 'time_requests':
      return showMyWorkspace(user)
    case 'shifts':
      return canAccess(user, 'shifts', 'view')
    case 'shift_schedule':
      return canAccess(user, 'shifts', 'schedule')
    case 'leaves_admin':
      return canAccess(user, 'leaves', 'view')
    case 'disputes_admin':
      return canAccess(user, 'disputes', 'view')
    case 'payroll':
      return canAccess(user, 'payroll', 'view')
    case 'fbr_payments':
      return canAccess(user, 'fbr_payments', 'view')
    case 'tax_certificate':
    case 'tax_certificate_my':
      return canAccess(user, 'tax_certificate', 'view') || showMyWorkspace(user)
    case 'tax_slabs':
      return canAccess(user, 'tax_slabs', 'view')
    case 'pf_config':
      return canAccess(user, 'pf_config', 'view')
    case 'company_policy':
      return canAccess(user, 'company_policy', 'view')
    case 'holidays':
      return canAccess(user, 'holidays', 'view')
    case 'my_attendance':
    case 'my_leaves':
    case 'my_disputes':
    case 'my_payslip':
      return showMyWorkspace(user)
    default: {
      const keys = PAGE_PERMISSION_MAP[menuId]
      if (keys) return canAccessAny(user, keys)
      return false
    }
  }
}
