import { formatRole as formatRoleFallback } from './roles'
import { fetchRoleLookup } from '../services/rolesApi'

let roleLabelMap = null
let roleLabelPromise = null

function applyRoleLabels(roles) {
  roleLabelMap = Object.fromEntries(
    (roles ?? []).map((role) => [role.code, role.name]),
  )
  return roleLabelMap
}

export async function loadRoleLabels({ force = false, companyId } = {}) {
  if (!force && roleLabelMap) return roleLabelMap
  if (!force && roleLabelPromise) return roleLabelPromise

  roleLabelPromise = fetchRoleLookup(companyId)
    .then(applyRoleLabels)
    .catch(() => {
      roleLabelMap = null
      return null
    })
    .finally(() => {
      roleLabelPromise = null
    })

  return roleLabelPromise
}

export function setRoleLabels(roles) {
  return applyRoleLabels(roles)
}

export function clearRoleLabelsCache() {
  roleLabelMap = null
  roleLabelPromise = null
}

export function getRoleLabel(role) {
  if (!role) return 'User'
  return roleLabelMap?.[role] ?? formatRoleFallback(role)
}

export const ROLE_BADGE = {
  superadmin: 'badge-red',
  companyadmin: 'badge-blue',
  hr: 'badge-teal',
  finance: 'badge-green',
  employee: 'badge-gray',
}

export function getRoleBadgeClass(role) {
  return ROLE_BADGE[role] ?? 'badge-gray'
}
