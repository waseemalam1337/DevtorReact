const TOKEN_KEY = 'hrm_access_token'
const IDENTITY_TOKEN_KEY = 'hrm_identity_token'
const USER_KEY = 'hrm_user'

export function normalizeAuthResponse(response) {
  return {
    token: response.token ?? response.Token,
    identityToken: response.identityToken ?? response.IdentityToken,
  }
}

export function saveAuth(response) {
  const { token, identityToken } = normalizeAuthResponse(response)
  if (!token || !identityToken) {
    throw new Error('Login response did not include both tokens.')
  }

  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(IDENTITY_TOKEN_KEY, identityToken)
  return { token, identityToken }
}

export function saveUser(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function getAuthTokens() {
  const token = localStorage.getItem(TOKEN_KEY)
  const identityToken = localStorage.getItem(IDENTITY_TOKEN_KEY)

  if (!token || !identityToken) return null
  return { token, identityToken }
}

export function getStoredUser() {
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null

  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(IDENTITY_TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}
