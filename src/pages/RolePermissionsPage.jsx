import { useCallback, useEffect, useMemo, useState } from 'react'
import Toast from '../components/Toast'
import {
  fetchRolePermissions,
  resetRolePermissions,
  saveRolePermissions,
} from '../services/rolePermissionsApi'
import { canViewPage } from '../utils/permissions'
import '../styles/role-permissions-page.css'
import '../styles/dashboard.css'

function getQueryParams() {
  const params = new URLSearchParams(window.location.search)
  return {
    companyId: params.get('companyId') || params.get('cid') || '',
    role: params.get('role') || 'hr',
  }
}

function syncQueryParams(companyId, role) {
  const url = new URL(window.location.href)
  if (companyId) url.searchParams.set('companyId', companyId)
  else url.searchParams.delete('companyId')
  if (role) url.searchParams.set('role', role)
  const next = `${url.pathname}${url.search}`
  window.history.replaceState(window.history.state, '', next)
}

function buildGrantedSet(modules) {
  const granted = new Set()
  ;(modules ?? []).forEach((mod) => {
    mod.permissions?.forEach((perm) => {
      if (perm.granted) granted.add(perm.key)
    })
  })
  return granted
}

export default function RolePermissionsPage({ user }) {
  const canAccess = canViewPage(user, 'role_permissions')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [saving, setSaving] = useState(false)
  const [selectedCompanyId, setSelectedCompanyId] = useState(() => getQueryParams().companyId)
  const [selectedRole, setSelectedRole] = useState(() => getQueryParams().role)
  const [granted, setGranted] = useState(() => new Set())

  const loadPermissions = useCallback(async (companyId, role) => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchRolePermissions({
        companyId: companyId || undefined,
        role: role || 'hr',
      })
      setData(result)
      setSelectedCompanyId(String(result.companyId))
      setSelectedRole(result.role)
      syncQueryParams(String(result.companyId), result.role)
      setGranted(buildGrantedSet(result.modules))
    } catch (err) {
      setError(err.message || 'Failed to load role permissions.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!canAccess) return
    const { companyId, role } = getQueryParams()
    loadPermissions(companyId, role)
  }, [canAccess, loadPermissions])

  const modulesWithState = useMemo(() => {
    if (!data?.modules) return []
    return data.modules.map((mod) => ({
      ...mod,
      permissions: mod.permissions.map((perm) => ({
        ...perm,
        granted: granted.has(perm.key),
      })),
    }))
  }, [data?.modules, granted])

  function showToast(message, type = 'success') {
    setToast({ message, type })
  }

  function handleCompanyChange(event) {
    const cid = event.target.value
    setSelectedCompanyId(cid)
    syncQueryParams(cid, selectedRole)
    loadPermissions(cid, selectedRole)
  }

  function handleRoleChange(role) {
    setSelectedRole(role)
    syncQueryParams(selectedCompanyId, role)
    loadPermissions(selectedCompanyId, role)
  }

  function togglePermission(key, checked) {
    setGranted((prev) => {
      const next = new Set(prev)
      if (checked) next.add(key)
      else next.delete(key)
      return next
    })
  }

  function toggleModule(module, checked) {
    const mod = data?.modules?.find((m) => m.module === module)
    if (!mod) return
    setGranted((prev) => {
      const next = new Set(prev)
      mod.permissions.forEach((perm) => {
        if (checked) next.add(perm.key)
        else next.delete(perm.key)
      })
      return next
    })
  }

  const roleReadOnly = data?.roleReadOnly ?? false

  function isModuleFullyGranted(mod) {
    if (!mod.permissions?.length) return false
    return mod.permissions.every((perm) => granted.has(perm.key))
  }

  async function handleSave(event) {
    event.preventDefault()
    setSaving(true)
    try {
      const body = {
        role: selectedRole,
        permissions: Array.from(granted),
      }
      if (user?.role === 'superadmin' && selectedCompanyId) {
        body.companyId = Number(selectedCompanyId)
      }
      const result = await saveRolePermissions(body)
      showToast(result.message || 'Permissions saved.')
      await loadPermissions(selectedCompanyId, selectedRole)
    } catch (err) {
      showToast(err.message || 'Failed to save permissions.', 'error')
    } finally {
      setSaving(false)
    }
  }

  function handleDiscard() {
    loadPermissions(selectedCompanyId, selectedRole)
  }

  async function handleReset() {
    if (!window.confirm('Reset to system defaults? All custom permissions will be removed.')) return
    try {
      const result = await resetRolePermissions({
        role: selectedRole,
        companyId: user?.role === 'superadmin' && selectedCompanyId
          ? Number(selectedCompanyId)
          : undefined,
      })
      showToast(result.message || 'Permissions reset.')
      await loadPermissions(selectedCompanyId, selectedRole)
    } catch (err) {
      showToast(err.message || 'Failed to reset permissions.', 'error')
    }
  }

  if (!canAccess) {
    return (
      <div className="card" style={{ padding: 24 }}>
        <p className="text-muted">You do not have permission to access role permissions.</p>
      </div>
    )
  }

  if (loading && !data) {
    return <div className="text-muted" style={{ padding: 24 }}>Loading role permissions…</div>
  }

  if (error && !data) {
    return <div className="text-danger" style={{ padding: 24 }}>{error}</div>
  }

  return (
    <div className="rp-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="section-header mb-3">
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 600 }}>Role Permissions</h2>
          <p className="text-muted text-sm mt-1">Control which features each role can access within your company</p>
        </div>
      </div>

      {data?.showCompanySelector && data.companies?.length > 0 && (
        <div className="rp-company-selector">
          <span className="rp-company-selector-label">
            <i className="fa-solid fa-building" style={{ marginRight: 5 }} aria-hidden="true" />
            Company:
          </span>
          <select
            className="form-select"
            style={{ width: 'auto' }}
            value={selectedCompanyId}
            onChange={handleCompanyChange}
          >
            {data.companies.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      )}

      {!data?.rbacReady ? (
        <div className="rp-upgrade-banner">
          <i className="fa-solid fa-triangle-exclamation" style={{ color: '#f59e0b', fontSize: 20, flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
          <div>
            <div className="rp-upgrade-title">Database upgrade required</div>
            <div className="rp-upgrade-text">
              Please run <strong>upgrade_v2_0.sql</strong> in phpMyAdmin to enable role-based permissions.
            </div>
          </div>
        </div>
      ) : (
        <div className="rp-layout">
          <div className="card rp-role-card">
            <div className="rp-role-card-header">
              Select Role
              <span style={{ fontWeight: 400, color: 'var(--gray-400)', marginLeft: 6 }}>
                ({(data?.roles ?? []).length})
              </span>
            </div>
            {(data?.roles ?? []).map((roleOption) => {
              const active = roleOption.id === selectedRole
              return (
                <button
                  key={roleOption.id}
                  type="button"
                  className={`rp-role-link${active ? ' active' : ''}`}
                  onClick={() => handleRoleChange(roleOption.id)}
                >
                  <i
                    className={`fa-solid ${roleOption.icon} rp-role-link-icon`}
                    style={{ color: roleOption.color }}
                    aria-hidden="true"
                  />
                  <span className={`rp-role-link-label${active ? ' active' : ''}`}>
                    {roleOption.label}
                    {roleOption.isFullAccess && (
                      <span style={{ fontSize: 10, marginLeft: 6, color: 'var(--gray-400)' }}>Full access</span>
                    )}
                    {!roleOption.isSystem && !roleOption.isFullAccess && (
                      <span style={{ fontSize: 10, marginLeft: 6, color: 'var(--primary)' }}>Custom</span>
                    )}
                  </span>
                  {active && <i className="fa-solid fa-chevron-right rp-role-link-chevron" aria-hidden="true" />}
                </button>
              )
            })}
            {(data?.roles ?? []).length === 0 && (
              <div style={{ padding: '12px 16px', fontSize: 13, color: 'var(--gray-500)' }}>
                No roles found. Create roles on the <strong>Roles</strong> page first.
              </div>
            )}
            <div className="rp-role-note">
              <i className="fa-solid fa-shield-halved" style={{ marginRight: 4 }} aria-hidden="true" />
              SuperAdmin and Company Admin always have full access and cannot be restricted.
            </div>
          </div>

          <div>
            <div className="rp-main-header">
              <div className="rp-main-title-row">
                <div
                  className="rp-role-icon-wrap"
                  style={{ background: data?.roleColor, color: data?.roleColor }}
                >
                  <i className={`fa-solid ${data?.roleIcon}`} style={{ color: data?.roleColor }} aria-hidden="true" />
                </div>
                <div>
                  <div className="rp-main-title">{data?.roleLabel} Permissions</div>
                  <div className="rp-main-subtitle">
                    {roleReadOnly
                      ? 'Full access — permissions cannot be restricted'
                      : data?.hasCustom
                        ? 'Custom permissions configured'
                        : 'Using system defaults'}
                  </div>
                </div>
              </div>
              {data?.hasCustom && !roleReadOnly && (
                <button type="button" className="btn btn-outline btn-sm rp-reset-btn" onClick={handleReset}>
                  <i className="fa-solid fa-rotate-left" aria-hidden="true" /> Reset to Defaults
                </button>
              )}
            </div>

            <form onSubmit={handleSave}>
              {modulesWithState.map((mod) => (
                <div key={mod.module} className="card rp-module-card">
                  <div className="rp-module-header">
                    <span className="rp-module-emoji">{mod.emoji}</span>
                    <div>
                      <div className="rp-module-title">{mod.label}</div>
                      {mod.description && <div className="rp-module-desc">{mod.description}</div>}
                    </div>
                    <label className="rp-module-toggle-all">
                      <input
                        type="checkbox"
                        checked={isModuleFullyGranted(mod)}
                        onChange={(e) => toggleModule(mod.module, e.target.checked)}
                        disabled={roleReadOnly}
                        style={{ width: 14, height: 14 }}
                      />
                      All
                    </label>
                  </div>
                  <div className="rp-perm-grid">
                    {mod.permissions.map((perm) => (
                      <label key={perm.key} className="rp-perm-item">
                        <input
                          type="checkbox"
                          checked={perm.granted}
                          onChange={(e) => togglePermission(perm.key, e.target.checked)}
                          disabled={roleReadOnly}
                        />
                        <div>
                          <div className="rp-perm-label">{perm.label}</div>
                          {perm.description && <div className="rp-perm-desc">{perm.description}</div>}
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              ))}

              {!modulesWithState.length && (
                <div className="card rp-empty">
                  <i className="fa-solid fa-shield-halved" aria-hidden="true" />
                  No permissions defined. Please run <strong>upgrade_v2_0.sql</strong> to seed the permissions table.
                </div>
              )}

              {modulesWithState.length > 0 && !roleReadOnly && (
                <div className="rp-form-actions">
                  <button type="button" className="btn btn-outline" onClick={handleDiscard} disabled={saving}>
                    Discard Changes
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    <i className="fa-solid fa-floppy-disk" aria-hidden="true" /> Save Permissions
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
