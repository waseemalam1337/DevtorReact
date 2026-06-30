import { useCallback, useEffect, useState } from 'react'
import Toast from '../components/Toast'
import {
  createDepartment,
  deleteDepartment,
  fetchDepartments,
  updateDepartment,
} from '../services/departmentsApi'
import '../styles/departments-page.css'
import '../styles/dashboard.css'

function DepartmentModal({ open, title, onClose, children, footer }) {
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

export default function DepartmentsPage({ user }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [showAdd, setShowAdd] = useState(false)
  const [editDept, setEditDept] = useState(null)
  const [saving, setSaving] = useState(false)

  const [addName, setAddName] = useState('')
  const [addDesc, setAddDesc] = useState('')
  const [addCompanyId, setAddCompanyId] = useState('')
  const [editName, setEditName] = useState('')
  const [editDesc, setEditDesc] = useState('')

  const loadDepartments = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchDepartments()
      setData(result)
      if (result.companies?.length) {
        setAddCompanyId((prev) => prev || String(result.companies[0].id))
      }
    } catch (err) {
      setError(err.message || 'Failed to load departments.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadDepartments()
  }, [loadDepartments])

  function openAddModal() {
    setAddName('')
    setAddDesc('')
    if (data?.companies?.length) {
      setAddCompanyId(String(data.companies[0].id))
    }
    setShowAdd(true)
  }

  function openEditModal(dept) {
    setEditDept(dept)
    setEditName(dept.name)
    setEditDesc(dept.description || '')
  }

  async function handleAdd(event) {
    event.preventDefault()
    if (!addName.trim()) return

    setSaving(true)
    try {
      const payload = {
        name: addName.trim(),
        description: addDesc.trim() || null,
      }
      if (data?.showCompany && addCompanyId) {
        payload.companyId = Number(addCompanyId)
      }
      const result = await createDepartment(payload)
      setToast({ message: result.message, type: 'success' })
      setShowAdd(false)
      await loadDepartments()
    } catch (err) {
      setToast({ message: err.message || 'Failed to add department.', type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  async function handleEdit(event) {
    event.preventDefault()
    if (!editDept || !editName.trim()) return

    setSaving(true)
    try {
      const result = await updateDepartment(editDept.id, {
        name: editName.trim(),
        description: editDesc.trim() || null,
      })
      setToast({ message: result.message, type: 'success' })
      setEditDept(null)
      await loadDepartments()
    } catch (err) {
      setToast({ message: err.message || 'Failed to update department.', type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(dept) {
    if (!window.confirm('Delete this department?')) return

    try {
      const result = await deleteDepartment(dept.id)
      setToast({ message: result.message, type: 'success' })
      await loadDepartments()
    } catch (err) {
      setToast({ message: err.message || 'Failed to delete department.', type: 'error' })
    }
  }

  if (loading && !data) {
    return <div className="empty-state" style={{ padding: 48 }}>Loading departments...</div>
  }

  if (error && !data) {
    return <div className="error-banner">{error}</div>
  }

  const departments = data?.departments ?? []
  const count = departments.length

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="dept-header">
        <div>
          <h2 className="dept-title">{count} Departments</h2>
          <p className="text-muted text-sm mt-1">Organize your company structure</p>
        </div>
        {data?.canManage && (
          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            <i className="fa-solid fa-plus" aria-hidden="true" /> Add Department
          </button>
        )}
      </div>

      <div className="dept-grid">
        {departments.length === 0 ? (
          <div className="card dept-empty">
            <i className="fa-solid fa-sitemap" aria-hidden="true" />
            <div style={{ color: 'var(--gray-500)' }}>No departments yet. Add your first one.</div>
          </div>
        ) : (
          departments.map((dept) => (
            <div key={dept.id} className="card dept-card">
              <div className="dept-card-top">
                <div className="dept-icon-wrap">
                  <i className="fa-solid fa-layer-group" aria-hidden="true" />
                </div>
                {data?.canManage && (
                  <div className="dept-card-actions">
                    <button type="button" className="btn btn-outline btn-xs" onClick={() => openEditModal(dept)}>
                      Edit
                    </button>
                    <button type="button" className="btn btn-danger btn-xs" onClick={() => handleDelete(dept)}>
                      Delete
                    </button>
                  </div>
                )}
              </div>
              <div className="dept-name">{dept.name}</div>
              {dept.description && <div className="dept-desc">{dept.description}</div>}
              {data?.showCompany && dept.companyName && (
                <div className="dept-company">{dept.companyName}</div>
              )}
              <div className="dept-footer">
                <i className="fa-solid fa-users" aria-hidden="true" />
                <span>
                  <strong>{dept.employeeCount}</strong>
                  {' '}
                  employee{dept.employeeCount !== 1 ? 's' : ''}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      <DepartmentModal
        open={showAdd}
        title="Add Department"
        onClose={() => setShowAdd(false)}
        footer={(
          <>
            <button type="button" className="btn btn-outline" onClick={() => setShowAdd(false)}>Cancel</button>
            <button type="submit" form="dept-add-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Adding...' : 'Add Department'}
            </button>
          </>
        )}
      >
        <form id="dept-add-form" onSubmit={handleAdd}>
          {data?.showCompany && (
            <div className="form-group">
              <label className="form-label">Company</label>
              <select
                className="form-select"
                value={addCompanyId}
                onChange={(e) => setAddCompanyId(e.target.value)}
                required
              >
                {(data.companies ?? []).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Department Name <span className="req">*</span></label>
            <input
              type="text"
              className="form-control"
              value={addName}
              onChange={(e) => setAddName(e.target.value)}
              required
              placeholder="e.g. Engineering"
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Description</label>
            <textarea
              className="form-control"
              rows={3}
              value={addDesc}
              onChange={(e) => setAddDesc(e.target.value)}
              placeholder="Brief description…"
            />
          </div>
        </form>
      </DepartmentModal>

      <DepartmentModal
        open={Boolean(editDept)}
        title="Edit Department"
        onClose={() => setEditDept(null)}
        footer={(
          <>
            <button type="button" className="btn btn-outline" onClick={() => setEditDept(null)}>Cancel</button>
            <button type="submit" form="dept-edit-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </>
        )}
      >
        <form id="dept-edit-form" onSubmit={handleEdit}>
          <div className="form-group">
            <label className="form-label">Department Name <span className="req">*</span></label>
            <input
              type="text"
              className="form-control"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              required
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Description</label>
            <textarea
              className="form-control"
              rows={3}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
            />
          </div>
        </form>
      </DepartmentModal>
    </>
  )
}
