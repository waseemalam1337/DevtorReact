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

export function isFullAccessRole(role) {
  return hasRole(role, 'superadmin', 'companyadmin')
}

export function isFullHierarchyRole(role) {
  return hasRole(role, 'superadmin', 'companyadmin', 'hr')
}

export function canAccess(user, module, action) {
  if (!user) return false
  if (isFullAccessRole(user.role)) return true
  const key = `${module}.${action}`
  return user.permissions?.[key] === true
}

export function showMyWorkspace(user) {
  if (!user) return false
  return hasRole(user.role, 'employee') || user.attendanceMandatory === true
}

export function canViewPage(user, pageId) {
  if (!user) return false
  if (['dashboard', 'profile', 'logout'].includes(pageId)) return true

  if (MY_WORKSPACE_PAGES.has(pageId)) {
    return showMyWorkspace(user) || isFullAccessRole(user.role)
  }

  if (pageId === 'attendance_calendar') {
    return canAccess(user, 'attendance', 'view') || showMyWorkspace(user)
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

  if (['roles', 'company_settings', 'role_permissions'].includes(pageId)) {
    return hasRole(user.role, 'superadmin', 'companyadmin')
  }

  if (pageId === 'employee_salary_history') {
    return canViewMenuItem(user, 'employees')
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
    case 'employee_hierarchy':
      return isFullHierarchyRole(user.role)
        || hasRole(user.role, 'employee')
        || user.attendanceMandatory === true
    case 'attendance_calendar':
    case 'attendance_overview':
      return canAccess(user, 'attendance', 'view')
    case 'time_requests_admin':
      return canAccess(user, 'time_requests', 'view')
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
      return canAccess(user, 'tax_certificate', 'view')
    case 'tax_slabs':
      return canAccess(user, 'tax_slabs', 'view')
    case 'pf_config':
      return canAccess(user, 'pf_config', 'view')
    case 'company_policy':
      return canAccess(user, 'company_policy', 'view')
    case 'holidays':
      return canAccess(user, 'holidays', 'view')
    default:
      return true
  }
}
