import { API_BASE_URL } from '../config/api'
import { clearAuth, getAuthTokens } from '../utils/authStorage'
import { apiGet } from './apiClient'

async function parseError(response) {
  try {
    const data = await response.json()
    return data.error ?? 'Something went wrong.'
  } catch {
    return 'Something went wrong.'
  }
}

export async function login(email, password) {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })

  if (!response.ok) {
    throw new Error(await parseError(response))
  }

  return response.json()
}

export async function fetchCurrentUser(tokensOverride = null) {
  let raw
  if (tokensOverride) {
    const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
      headers: {
        Authorization: `Bearer ${tokensOverride.token}`,
        'X-Identity-Token': tokensOverride.identityToken,
      },
    })

    if (!response.ok) {
      throw new Error(await parseError(response))
    }

    raw = await response.json()
  } else {
    raw = await apiGet('/api/auth/me')
  }

  return normalizeCurrentUser(raw)
}

export function normalizeCurrentUser(raw) {
  const permissionsRaw = raw.permissions ?? raw.Permissions ?? {}
  const permissions = Object.fromEntries(
    Object.entries(permissionsRaw).map(([key, value]) => [key, value === true]),
  )

  return {
    userId: raw.userId ?? raw.UserId,
    email: raw.email ?? raw.Email ?? '',
    name: raw.name ?? raw.Name ?? '',
    role: raw.role ?? raw.Role ?? 'employee',
    companyId: raw.companyId ?? raw.CompanyId ?? null,
    companyName: raw.companyName ?? raw.CompanyName ?? null,
    companyLogo: raw.companyLogo ?? raw.CompanyLogo ?? null,
    designation: raw.designation ?? raw.Designation ?? null,
    departmentName: raw.departmentName ?? raw.DepartmentName ?? null,
    attendanceMandatory: raw.attendanceMandatory ?? raw.AttendanceMandatory ?? false,
    permissions,
  }
}

export async function logout() {
  const tokens = getAuthTokens()

  try {
    if (tokens?.token && tokens?.identityToken) {
      await fetch(`${API_BASE_URL}/api/auth/logout`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokens.token}`,
          'X-Identity-Token': tokens.identityToken,
        },
      })
    }
  } catch {
    // Always clear local session even if the API call fails.
  } finally {
    clearAuth()
  }
}
