const ROLE_LABELS = {
  superadmin: 'Super Admin',
  companyadmin: 'Company Admin',
  hr: 'HR',
  finance: 'Finance',
  employee: 'Employee',
}

export function formatRole(role) {
  if (!role) return 'User'
  return ROLE_LABELS[role] ?? role.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

export function hasRole(userRole, ...allowedRoles) {
  return allowedRoles.includes(userRole)
}

export function shouldShowDashboardClock(role) {
  return !hasRole(role, 'superadmin', 'companyadmin')
}

export function getInitials(name) {
  if (!name) return 'U'
  const parts = name.trim().split(/\s+/)
  return parts
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}
