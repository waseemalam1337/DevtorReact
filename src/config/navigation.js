import { hasRole } from '../utils/roles'
import { canViewMenuItem, isFullHierarchyRole, showMyWorkspace } from '../utils/permissions'

const CORE_MENU_IDS = new Set([
  'dashboard',
  'profile',
  'logout',
])

const ADMIN_MENU_IDS = new Set([
  'dashboard',
  'employees',
  'departments',
  'roles',
  'company_settings',
  'role_permissions',
  'pf_config',
  'company_policy',
  'attendance_calendar',
  'attendance_overview',
  'time_requests_admin',
  'shifts',
  'shift_schedule',
  'leaves_admin',
  'disputes_admin',
  'payroll',
  'fbr_payments',
  'tax_certificate',
  'tax_slabs',
  'holidays',
  'profile',
  'logout',
])

const SUPERADMIN_MENU_IDS = new Set([
  'companies',
  'user_management',
])

const MY_WORKSPACE_MENU_IDS = new Set([
  'my_attendance',
  'attendance_calendar',
  'time_requests',
  'my_leaves',
  'my_disputes',
  'my_payslip',
  'tax_certificate_my',
  'employee_hierarchy',
])

const EMPLOYEE_MENU_IDS = new Set([
  'dashboard',
  'my_attendance',
  'attendance_calendar',
  'time_requests',
  'my_leaves',
  'my_disputes',
  'my_payslip',
  'tax_certificate_my',
  'employee_hierarchy',
  'profile',
  'logout',
])

function getVisibleMenuIds(user) {
  const role = user?.role ?? 'employee'

  if (hasRole(role, 'employee')) {
    return new Set(EMPLOYEE_MENU_IDS)
  }

  const ids = new Set(ADMIN_MENU_IDS)
  if (hasRole(role, 'superadmin', 'companyadmin', 'hr')) {
    ids.add('employee_hierarchy')
  }
  if (role === 'superadmin') {
    SUPERADMIN_MENU_IDS.forEach((id) => ids.add(id))
  }
  if (showMyWorkspace(user)) {
    MY_WORKSPACE_MENU_IDS.forEach((id) => ids.add(id))
  }
  return ids
}

function item(id, label, icon, roles = null) {
  return { id, label, icon, roles }
}

const NAV_SECTIONS = [
  {
    section: 'Overview',
    roles: ['superadmin', 'companyadmin', 'hr', 'employee', 'finance'],
    items: [item('dashboard', 'Dashboard', 'fa-gauge-high')],
  },
  {
    section: 'Super Admin',
    roles: ['superadmin'],
    items: [
      item('companies', 'Companies', 'fa-building'),
      item('user_management', 'User Management', 'fa-users-gear'),
    ],
  },
  {
    section: 'Management',
    roles: ['superadmin', 'companyadmin', 'hr', 'finance'],
    items: [
      item('employees', 'Employees', 'fa-users', ['superadmin', 'companyadmin', 'hr', 'finance']),
      item('employee_hierarchy', 'Org Hierarchy', 'fa-sitemap', ['superadmin', 'companyadmin', 'hr']),
      item('departments', 'Departments', 'fa-sitemap', ['superadmin', 'companyadmin', 'hr']),
      item('roles', 'Roles', 'fa-user-tag', ['superadmin', 'companyadmin']),
    ],
  },
  {
    section: 'Settings',
    roles: ['superadmin', 'companyadmin'],
    items: [
      item('company_settings', 'Company Settings', 'fa-gear'),
      item('role_permissions', 'Role Permissions', 'fa-shield-halved'),
      item('pf_config', 'Provident Fund', 'fa-percent'),
      item('company_policy', 'Company Policy', 'fa-shield-halved'),
    ],
  },
  {
    section: 'HR Operations',
    roles: ['superadmin', 'companyadmin', 'hr', 'finance'],
    items: [
      item('attendance_calendar', 'Attendance', 'fa-clock'),
      item('attendance_overview', 'Attendance Overview', 'fa-table-list'),
      item('time_requests_admin', 'Time Requests', 'fa-clock-rotate-left'),
      item('shifts', 'Shifts', 'fa-user-clock'),
      item('shift_schedule', 'Shift Scheduling', 'fa-calendar-week'),
      item('leaves_admin', 'Leave Requests', 'fa-calendar-days'),
      item('disputes_admin', 'Disputes', 'fa-triangle-exclamation'),
      item('pf_config', 'Provident Fund', 'fa-percent', ['hr', 'finance']),
      item('company_policy', 'Company Policy', 'fa-shield-halved', ['hr', 'finance']),
      item('payroll', 'Payroll', 'fa-money-check-dollar'),
      item('fbr_payments', 'FBR Tax Payments', 'fa-landmark'),
      item('tax_certificate', 'Tax Certificate', 'fa-certificate'),
      item('tax_slabs', 'Tax Slabs', 'fa-landmark'),
      item('holidays', 'Public Holidays', 'fa-calendar-day'),
    ],
  },
  {
    section: 'My Workspace',
    showWhen: showMyWorkspace,
    items: [
      item('my_attendance', 'My Attendance', 'fa-fingerprint'),
      item('attendance_calendar', 'My Calendar', 'fa-calendar-days'),
      item('time_requests', 'Missing Time', 'fa-clock-rotate-left'),
      item('my_leaves', 'My Leaves', 'fa-calendar-days'),
      item('my_disputes', 'My Disputes', 'fa-triangle-exclamation'),
      item('my_payslip', 'My Payslip', 'fa-file-invoice-dollar'),
      item('tax_certificate_my', 'Tax Certificate', 'fa-certificate'),
      item('employee_hierarchy', 'Org Hierarchy', 'fa-sitemap'),
    ],
  },
  {
    section: 'Account',
    roles: null,
    items: [
      item('profile', 'Profile', 'fa-user-gear'),
      item('logout', 'Logout', 'fa-right-from-bracket'),
    ],
  },
]

export function getNavigationForUser(user) {
  const role = user?.role ?? 'employee'
  const visibleMenuIds = getVisibleMenuIds(user)

  return NAV_SECTIONS.map((group) => {
    if (group.showWhen && !group.showWhen(user)) return null
    if (group.roles && !hasRole(role, ...group.roles)) return null

    const items = group.items.filter((navItem) => {
      if (!visibleMenuIds.has(navItem.id) && !CORE_MENU_IDS.has(navItem.id)) return false
      if (navItem.roles && !hasRole(role, ...navItem.roles)) return false
      if (group.section === 'My Workspace') {
        if (navItem.id === 'employee_hierarchy' && isFullHierarchyRole(role)) return false
        return true
      }
      if (CORE_MENU_IDS.has(navItem.id)) return true
      return canViewMenuItem(user, navItem.id)
    })

    if (!items.length) return null

    return { section: group.section, items }
  }).filter(Boolean)
}
