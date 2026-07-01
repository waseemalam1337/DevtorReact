import { apiGet, apiPost, apiPut } from './apiClient'

function normalizePermissionItem(raw) {
  return {
    module: raw.module ?? raw.Module ?? '',
    action: raw.action ?? raw.Action ?? '',
    key: raw.key ?? raw.Key ?? '',
    label: raw.label ?? raw.Label ?? '',
    description: raw.description ?? raw.Description ?? null,
    granted: raw.granted ?? raw.Granted ?? false,
  }
}

function normalizeModuleGroup(raw) {
  return {
    module: raw.module ?? raw.Module ?? '',
    emoji: raw.emoji ?? raw.Emoji ?? '📌',
    label: raw.label ?? raw.Label ?? '',
    description: raw.description ?? raw.Description ?? null,
    permissions: (raw.permissions ?? raw.Permissions ?? []).map(normalizePermissionItem),
  }
}

function normalizeRoleOption(raw) {
  return {
    id: raw.id ?? raw.Id ?? '',
    label: raw.label ?? raw.Label ?? '',
    color: raw.color ?? raw.Color ?? 'var(--primary)',
    icon: raw.icon ?? raw.Icon ?? 'fa-user-tag',
    isFullAccess: raw.isFullAccess ?? raw.IsFullAccess ?? false,
    isSystem: raw.isSystem ?? raw.IsSystem ?? false,
  }
}

function normalizeRolePermissionsResponse(raw) {
  return {
    rbacReady: raw.rbacReady ?? raw.RbacReady ?? false,
    companyId: raw.companyId ?? raw.CompanyId ?? 0,
    role: raw.role ?? raw.Role ?? 'hr',
    roleLabel: raw.roleLabel ?? raw.RoleLabel ?? '',
    roleColor: raw.roleColor ?? raw.RoleColor ?? 'var(--primary)',
    roleIcon: raw.roleIcon ?? raw.RoleIcon ?? 'fa-user-tag',
    hasCustom: raw.hasCustom ?? raw.HasCustom ?? false,
    roleReadOnly: raw.roleReadOnly ?? raw.RoleReadOnly ?? false,
    showCompanySelector: raw.showCompanySelector ?? raw.ShowCompanySelector ?? false,
    companies: (raw.companies ?? raw.Companies ?? []).map((c) => ({
      id: c.id ?? c.Id,
      name: c.name ?? c.Name ?? '',
    })),
    roles: (raw.roles ?? raw.Roles ?? []).map(normalizeRoleOption),
    modules: (raw.modules ?? raw.Modules ?? []).map(normalizeModuleGroup),
  }
}

export function fetchRolePermissions({ companyId, role } = {}) {
  const params = new URLSearchParams()
  if (companyId) params.set('companyId', companyId)
  if (role) params.set('role', role)
  const query = params.toString() ? `?${params.toString()}` : ''
  return apiGet(`/api/role-permissions${query}`).then(normalizeRolePermissionsResponse)
}

export function saveRolePermissions(body) {
  return apiPut('/api/role-permissions', body)
}

export function resetRolePermissions({ companyId, role }) {
  const params = new URLSearchParams({ role })
  if (companyId) params.set('companyId', companyId)
  return apiPost(`/api/role-permissions/reset?${params.toString()}`)
}
