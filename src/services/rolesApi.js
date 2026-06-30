import { apiDelete, apiGet, apiPost, apiPut } from './apiClient'

function normalizeRoleOption(raw) {
  return {
    code: raw.code ?? raw.Code ?? '',
    name: raw.name ?? raw.Name ?? '',
  }
}

function normalizeRole(raw) {
  return {
    id: raw.id ?? raw.Id,
    companyId: raw.companyId ?? raw.CompanyId ?? null,
    companyName: raw.companyName ?? raw.CompanyName ?? null,
    code: raw.code ?? raw.Code ?? '',
    name: raw.name ?? raw.Name ?? '',
    description: raw.description ?? raw.Description ?? null,
    isSystem: raw.isSystem ?? raw.IsSystem ?? false,
    isActive: raw.isActive ?? raw.IsActive ?? true,
    assignMinRole: raw.assignMinRole ?? raw.AssignMinRole ?? 'companyadmin',
    userCount: raw.userCount ?? raw.UserCount ?? 0,
  }
}

export function fetchRoleLookup(companyId) {
  const query = companyId ? `?companyId=${companyId}` : ''
  return apiGet(`/api/roles/lookup${query}`).then((raw) =>
    (Array.isArray(raw) ? raw : []).map(normalizeRoleOption),
  )
}

export function fetchRoles() {
  return apiGet('/api/roles').then((raw) => ({
    items: (raw.items ?? raw.Items ?? []).map(normalizeRole),
    companies: (raw.companies ?? raw.Companies ?? []).map((c) => ({
      id: c.id ?? c.Id,
      name: c.name ?? c.Name ?? '',
    })),
    showCompany: raw.showCompany ?? raw.ShowCompany ?? false,
    needsUpgrade: raw.needsUpgrade ?? raw.NeedsUpgrade ?? false,
  }))
}

export function fetchAssignableRoles() {
  return apiGet('/api/roles/assignable').then((raw) =>
    (Array.isArray(raw) ? raw : []).map(normalizeRoleOption),
  )
}

export async function createRole(payload) {
  const raw = await apiPost('/api/roles', payload)
  return {
    message: raw.message ?? raw.Message ?? 'Role created successfully.',
    role: raw.role ? normalizeRole(raw.role) : null,
  }
}

export async function updateRole(id, payload) {
  const raw = await apiPut(`/api/roles/${id}`, payload)
  return {
    message: raw.message ?? raw.Message ?? 'Role updated successfully.',
    role: raw.role ? normalizeRole(raw.role) : null,
  }
}

export async function deleteRole(id) {
  const raw = await apiDelete(`/api/roles/${id}`)
  return {
    message: raw?.message ?? raw?.Message ?? 'Role deleted successfully.',
  }
}
