import { useCallback, useEffect, useState } from 'react'
import Toast from '../components/Toast'
import { createRole, deleteRole, fetchRoles, updateRole } from '../services/rolesApi'
import { canViewPage } from '../utils/permissions'
import { clearRoleLabelsCache } from '../utils/roleLabels'
import '../styles/departments-page.css'
import '../styles/dashboard.css'

const ASSIGN_MIN_ROLE_OPTIONS = [
  { value: 'hr', label: 'HR and above' },
  { value: 'companyadmin', label: 'Company Admin and above' },
  { value: 'superadmin', label: 'Super Admin only' },
]

function RoleModal({ open, title, onClose, children, footer }) {
  if (!open) return null

  return (
    <div className="dept-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dept-modal" onClick={(e) => e.stopPropagation()}>
        <div className="dept-modal-header">
          <div className="dept-modal-title">{title}</div>
          <button type="button" className="dept-modal-close" onClick={onClose} aria-label="Close">&times;</button>
        </div>
        <div className="dept-modal-body">{children}</div>
        {footer && <div className="dept-modal-footer">{footer}</div>}
      </div>
    </div>
  )
}

function assignMinRoleLabel(value) {
  return ASSIGN_MIN_ROLE_OPTIONS.find((o) => o.value === value)?.label ?? value
}

export default function RolesPage({ user, onNavigate }) {
  const canAccess = canViewPage(user, 'roles')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [showAdd, setShowAdd] = useState(false)
  const [editRole, setEditRole] = useState(null)
  const [saving, setSaving] = useState(false)

  const [addName, setAddName] = useState('')
  const [addCode, setAddCode] = useState('')
  const [addDesc, setAddDesc] = useState('')
  const [addCompanyId, setAddCompanyId] = useState('')
  const [addAssignMinRole, setAddAssignMinRole] = useState('companyadmin')
  const [editName, setEditName] = useState('')
  const [editDesc, setEditDesc] = useState('')
  const [editActive, setEditActive] = useState(true)
  const [editAssignMinRole, setEditAssignMinRole] = useState('companyadmin')

  const loadRoles = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchRoles()
      setData(result)
      if (result.companies?.length) {
        setAddCompanyId((prev) => prev || String(result.companies[0].id))
      }
    } catch (err) {
      setError(err.message || 'Failed to load roles.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!canAccess) return
    loadRoles()
  }, [canAccess, loadRoles])

  function openAddModal() {
    setAddName('')
    setAddCode('')
    setAddDesc('')
    setAddAssignMinRole('companyadmin')
    if (data?.companies?.length) {
      setAddCompanyId(String(data.companies[0].id))
    }
    setShowAdd(true)
  }

  function openEditModal(role) {
    setEditRole(role)
    setEditName(role.name)
    setEditDesc(role.description || '')
    setEditActive(role.isActive)
    setEditAssignMinRole(role.assignMinRole || 'companyadmin')
  }

  async function handleAdd(event) {
    event.preventDefault()
    if (!addName.trim()) return

    setSaving(true)
    try {
      const payload = {
        name: addName.trim(),
        code: addCode.trim() || undefined,
        description: addDesc.trim() || null,
        assignMinRole: addAssignMinRole,
      }
      if (data?.showCompany && addCompanyId) {
        payload.companyId = Number(addCompanyId)
      }
      const result = await createRole(payload)
      setToast({ message: result.message, type: 'success' })
      setShowAdd(false)
      clearRoleLabelsCache()
      await loadRoles()
    } catch (err) {
      setToast({ message: err.message || 'Failed to add role.', type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  async function handleEdit(event) {
    event.preventDefault()
    if (!editRole || !editName.trim()) return

    setSaving(true)
    try {
      const result = await updateRole(editRole.id, {
        name: editName.trim(),
        description: editDesc.trim() || null,
        isActive: editActive,
        assignMinRole: editRole.isSystem ? undefined : editAssignMinRole,
      })
      setToast({ message: result.message, type: 'success' })
      setEditRole(null)
      clearRoleLabelsCache()
      await loadRoles()
    } catch (err) {
      setToast({ message: err.message || 'Failed to update role.', type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(role) {
    if (!window.confirm(`Delete role "${role.name}"?`)) return

    try {
      const result = await deleteRole(role.id)
      setToast({ message: result.message, type: 'success' })
      clearRoleLabelsCache()
      await loadRoles()
    } catch (err) {
      setToast({ message: err.message || 'Failed to delete role.', type: 'error' })
    }
  }

  function openRolePermissions(role) {
    if (!onNavigate) return
    const companyId = role.companyId ?? user?.companyId ?? data?.companies?.[0]?.id
    onNavigate('role_permissions', {
      companyId: companyId ? Number(companyId) : undefined,
      role: role.code,
    })
  }

  if (!canAccess) {
    return (
      <div className="card" style={{ padding: 24 }}>
        <p>You do not have permission to manage roles.</p>
      </div>
    )
  }

  if (loading && !data) {
    return <div className="card" style={{ padding: 24 }}>Loading roles...</div>
  }

  if (error && !data) {
    return <div className="card" style={{ padding: 24 }}><p>{error}</p></div>
  }

  const isSuperAdmin = user?.role === 'superadmin'

  function canEditRole(role) {
    if (!role.isSystem) return true
    // Global system roles (no company) — only superadmin may edit
    if (!role.companyId) return isSuperAdmin
    return true
  }

  const roles = data?.items ?? []

  return (
    <div>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="dept-header">
        <div>
          <h2 className="dept-title">Roles</h2>
          <p className="text-muted text-sm mt-1">Manage assignable employee roles for your organization</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          <i className="fa-solid fa-plus" /> Add Role
        </button>
      </div>

      {data?.needsUpgrade && (
        <div className="card" style={{ padding: 14, marginBottom: 16, background: '#fef3c7', border: '1px solid #fde68a' }}>
          <strong>Run upgrade_roles.sql</strong> on your database to enable role management.
        </div>
      )}

      {roles.length === 0 ? (
        <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--gray-400)' }}>
          No roles found.
        </div>
      ) : (
        <div className="dept-grid">
          {roles.map((role) => (
            <div key={role.id} className="card dept-card">
              <div className="dept-card-top">
                <div className="dept-icon-wrap">
                  <i className="fa-solid fa-user-tag" style={{ color: 'var(--primary)' }} />
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {role.isSystem && <span className="badge badge-gray">System</span>}
                  {!role.isActive && <span className="badge badge-amber">Inactive</span>}
                </div>
              </div>
              <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>{role.name}</div>
              <div style={{ fontSize: 12, color: 'var(--gray-400)', fontFamily: 'var(--mono)', marginBottom: 8 }}>{role.code}</div>
              {role.description && (
                <div style={{ fontSize: 13, color: 'var(--gray-500)', marginBottom: 10 }}>{role.description}</div>
              )}
              <div style={{ fontSize: 12, color: 'var(--gray-500)', marginBottom: 12 }}>
                {data?.showCompany && <div>Company: {role.companyName}</div>}
                <div>Assignable by: {assignMinRoleLabel(role.assignMinRole)}</div>
                <div>Users: {role.userCount}</div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {role.code !== 'superadmin' && (
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => openRolePermissions(role)}>
                    <i className="fa-solid fa-shield-halved" /> Permissions
                  </button>
                )}
                {canEditRole(role) ? (
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => openEditModal(role)}>
                    <i className="fa-solid fa-pen" /> Edit
                  </button>
                ) : (
                  <span className="text-muted text-sm" title="Global system roles can only be edited by Super Admin">
                    View only
                  </span>
                )}
                {!role.isSystem && (
                  <button type="button" className="btn btn-outline btn-sm" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(role)}>
                    <i className="fa-solid fa-trash" /> Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <RoleModal
        open={showAdd}
        title="Add Role"
        onClose={() => setShowAdd(false)}
        footer={(
          <>
            <button type="button" className="btn btn-outline" onClick={() => setShowAdd(false)}>Cancel</button>
            <button type="submit" form="add-role-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Role'}
            </button>
          </>
        )}
      >
        <form id="add-role-form" onSubmit={handleAdd}>
          <div className="form-group">
            <label className="form-label">Role Name <span className="req">*</span></label>
            <input className="form-control" value={addName} onChange={(e) => setAddName(e.target.value)} required placeholder="e.g. Team Lead" />
          </div>
          <div className="form-group">
            <label className="form-label">Role Code</label>
            <input className="form-control" value={addCode} onChange={(e) => setAddCode(e.target.value)} placeholder="Auto-generated from name if empty" />
            <div style={{ fontSize: 12, color: 'var(--gray-400)', marginTop: 4 }}>Lowercase slug used in user accounts, e.g. team_lead</div>
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-control" rows={2} value={addDesc} onChange={(e) => setAddDesc(e.target.value)} />
          </div>
          {data?.showCompany && (
            <div className="form-group">
              <label className="form-label">Company</label>
              <select className="form-select" value={addCompanyId} onChange={(e) => setAddCompanyId(e.target.value)} required>
                {data.companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Who can assign this role</label>
            <select className="form-select" value={addAssignMinRole} onChange={(e) => setAddAssignMinRole(e.target.value)}>
              {ASSIGN_MIN_ROLE_OPTIONS.filter((o) => user?.role === 'superadmin' || o.value !== 'superadmin').map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </form>
      </RoleModal>

      <RoleModal
        open={!!editRole}
        title="Edit Role"
        onClose={() => setEditRole(null)}
        footer={(
          <>
            <button type="button" className="btn btn-outline" onClick={() => setEditRole(null)}>Cancel</button>
            <button type="submit" form="edit-role-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </>
        )}
      >
        {editRole && (
          <form id="edit-role-form" onSubmit={handleEdit}>
            {editRole.isSystem && !editRole.companyId && (
              <div style={{ background: 'var(--primary-light)', borderRadius: 'var(--radius)', padding: '10px 12px', fontSize: 12.5, color: 'var(--primary)', marginBottom: 14 }}>
                <i className="fa-solid fa-circle-info" style={{ marginRight: 6 }} />
                This is a global system role. Changes affect all companies on the platform.
              </div>
            )}
            <div className="form-group">
              <label className="form-label">Role Code</label>
              <input className="form-control" value={editRole.code} disabled />
            </div>
            <div className="form-group">
              <label className="form-label">Role Name <span className="req">*</span></label>
              <input className="form-control" value={editName} onChange={(e) => setEditName(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-control" rows={2} value={editDesc} onChange={(e) => setEditDesc(e.target.value)} />
            </div>
            {!editRole.isSystem && (
              <div className="form-group">
                <label className="form-label">Who can assign this role</label>
                <select className="form-select" value={editAssignMinRole} onChange={(e) => setEditAssignMinRole(e.target.value)}>
                  {ASSIGN_MIN_ROLE_OPTIONS.filter((o) => user?.role === 'superadmin' || o.value !== 'superadmin').map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="checkbox" checked={editActive} onChange={(e) => setEditActive(e.target.checked)} />
                Active
              </label>
            </div>
          </form>
        )}
      </RoleModal>
    </div>
  )
}
