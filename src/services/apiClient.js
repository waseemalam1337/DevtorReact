import { API_BASE_URL } from '../config/api'
import { clearAuth, getAuthTokens } from '../utils/authStorage'

async function parseError(response) {
  try {
    const data = await response.json()
    return data.error ?? 'Something went wrong.'
  } catch {
    return 'Something went wrong.'
  }
}

export async function apiGet(path) {
  const tokens = getAuthTokens()
  if (!tokens?.token || !tokens?.identityToken) {
    throw new Error('Not authenticated.')
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      Authorization: `Bearer ${tokens.token}`,
      'X-Identity-Token': tokens.identityToken,
    },
  })

  if (!response.ok) {
    if (response.status === 401) clearAuth()
    throw new Error(await parseError(response))
  }

  return response.json()
}

async function apiRequest(method, path, body) {
  const tokens = getAuthTokens()
  if (!tokens?.token || !tokens?.identityToken) {
    throw new Error('Not authenticated.')
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${tokens.token}`,
      'X-Identity-Token': tokens.identityToken,
      'Content-Type': 'application/json',
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (!response.ok) {
    if (response.status === 401) clearAuth()
    throw new Error(await parseError(response))
  }

  return response.json()
}

export function apiPost(path, body) {
  return apiRequest('POST', path, body)
}

export function apiPut(path, body) {
  return apiRequest('PUT', path, body)
}

export function apiDelete(path) {
  return apiRequest('DELETE', path)
}

export async function apiPostForm(path, formData) {
  const tokens = getAuthTokens()
  if (!tokens?.token || !tokens?.identityToken) {
    throw new Error('Not authenticated.')
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${tokens.token}`,
      'X-Identity-Token': tokens.identityToken,
    },
    body: formData,
  })

  if (!response.ok) {
    if (response.status === 401) clearAuth()
    throw new Error(await parseError(response))
  }

  return response.json()
}

export async function apiPutForm(path, formData) {
  const tokens = getAuthTokens()
  if (!tokens?.token || !tokens?.identityToken) {
    throw new Error('Not authenticated.')
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${tokens.token}`,
      'X-Identity-Token': tokens.identityToken,
    },
    body: formData,
  })

  if (!response.ok) {
    if (response.status === 401) clearAuth()
    throw new Error(await parseError(response))
  }

  return response.json()
}
