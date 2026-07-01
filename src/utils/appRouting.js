const PAGE_PATHS = {
  dashboard: '/',
  companies: '/companies',
  user_management: '/user-management',
  attendance_calendar: '/attendance',
  attendance_overview: '/attendance-overview',
  my_attendance: '/my-attendance',
  employees: '/employees',
  employee_hierarchy: '/org-hierarchy',
  departments: '/departments',
  roles: '/roles',
  company_settings: '/company-settings',
  role_permissions: '/role-permissions',
  pf_config: '/pf-config',
  company_policy: '/company-policy',
  shifts: '/shifts',
  shift_schedule: '/shift-schedule',
  time_requests_admin: '/time-requests',
  leaves_admin: '/leaves',
  disputes_admin: '/disputes',
  payroll: '/payroll',
  fbr_payments: '/fbr-payments',
  tax_certificate: '/tax-certificate',
  tax_certificate_my: '/my-tax-certificate',
  tax_slabs: '/tax-slabs',
  holidays: '/holidays',
  profile: '/profile',
  time_requests: '/missing-time',
  my_leaves: '/my-leaves',
  my_disputes: '/my-disputes',
  my_payslip: '/my-payslip',
}

const SALARY_HISTORY_PATTERN = /^\/employees\/(\d+)\/salary-history$/
const PAYSLIP_PATTERN = /^\/payslip\/(\d+)$/

export function getRouteParams(pathname) {
  const path = (pathname || '/').replace(/\/$/, '') || '/'
  const salaryMatch = path.match(SALARY_HISTORY_PATTERN)
  if (salaryMatch) return { employeeId: Number(salaryMatch[1]) }
  const payslipMatch = path.match(PAYSLIP_PATTERN)
  if (payslipMatch) return { payrollId: Number(payslipMatch[1]) }
  return {}
}

export function getPathForPage(pageId, params = {}) {
  if (!pageId || pageId === 'logout') return '/'

  if (pageId === 'employee_salary_history' && params.employeeId) {
    return `/employees/${params.employeeId}/salary-history`
  }

  if (PAGE_PATHS[pageId]) return PAGE_PATHS[pageId]
  return `/${pageId.replace(/_/g, '-')}`
}

export function getPageFromPath(pathname) {
  const path = (pathname || '/').replace(/\/$/, '') || '/'

  if (SALARY_HISTORY_PATTERN.test(path)) return 'employee_salary_history'
  if (PAYSLIP_PATTERN.test(path)) return 'payslip_view'

  const matched = Object.entries(PAGE_PATHS).find(([, routePath]) => routePath === path)
  if (matched) return matched[0]

  if (path === '/') return 'dashboard'

  return path.slice(1).replace(/-/g, '_') || 'dashboard'
}

export function syncUrl(pageId, { replace = false, params = {} } = {}) {
  let path = getPathForPage(pageId, params)
  const search = new URLSearchParams()
  if (params.companyId) search.set('companyId', String(params.companyId))
  if (params.role) search.set('role', params.role)
  const query = search.toString()
  if (query) path = `${path}?${query}`

  const currentPath = window.location.pathname.replace(/\/$/, '') || '/'
  const currentSearch = window.location.search
  const targetPath = path.split('?')[0].replace(/\/$/, '') || '/'
  const targetSearch = path.includes('?') ? `?${path.split('?')[1]}` : ''

  const state = { pageId, params }

  if (currentPath === targetPath && currentSearch === targetSearch) {
    window.history.replaceState(state, '', path)
    return
  }

  if (replace) {
    window.history.replaceState(state, '', path)
  } else {
    window.history.pushState(state, '', path)
  }
}
