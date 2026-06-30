const configuredUrl = import.meta.env.VITE_API_URL?.trim()

// ASP.NET API (HTTPS profile: https://localhost:7192). Not the Vite dev server (5173).
export const API_BASE_URL = configuredUrl || 'https://localhost:7192'

export function getUploadUrl(relativePath) {
  if (!relativePath) return null
  return `${API_BASE_URL.replace(/\/$/, '')}/${relativePath.replace(/^\//, '')}`
}
