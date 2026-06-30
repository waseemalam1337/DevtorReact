import { useCallback, useEffect, useMemo, useState, Fragment } from 'react'
import AdminModal from '../components/AdminModal'
import Toast from '../components/Toast'
import RoleBadge from '../components/RoleBadge'
import {
  createManagedUser,
  deleteManagedUser,
  fetchManagedUsers,
  fetchUserManagementFormData,
  toggleManagedUserStatus,
  updateManagedUser,
} from '../services/userManagementApi'
import { formatDate, formatMoney } from '../utils/formatters'
import { getSalaryPreview } from '../utils/salaryPreview'
import { getInitials } from '../utils/roles'
import '../styles/admin-pages.css'
import '../styles/attendance-calendar.css'
import '../styles/dashboard.css'
import '../styles/employees.css'

const PAGE_SIZE = 10

const ROLE_OPTIONS = [
  { value: 'employee', label: 'Employee' },
  { value: 'hr', label: 'HR Manager' },
  { value: 'finance', label: 'Finance' },
  { value: 'companyadmin', label: 'Company Admin' },
]

const EMPTY_USER = {
  companyId: '',
  departmentId: '',
  name: '',
  email: '',
  password: '',
  role: 'employee',
  designation: '',
  phone: '',
  cnic: '',
  dateOfJoining: new Date().toISOString().slice(0, 10),
  basicSalary: '0',
  houseRentAllowance: '0',
  medicalAllowance: '0',
  transportAllowance: '0',
  otherAllowance: '0',
  status: 'active',
}

function getEditFromQuery() {
  const edit = Number(new URLSearchParams(window.location.search).get('edit'))
  return Number.isFinite(edit) && edit > 0 ? edit : null
}

function Pagination({ page, pageSize, totalCount, totalPages, onPageChange }) {
  if (totalCount === 0) return null

  const start = (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, totalCount)

  const pages = []
  const maxVisible = 5
  let startPage = Math.max(1, page - Math.floor(maxVisible / 2))
  let endPage = Math.min(totalPages, startPage + maxVisible - 1)
  if (endPage - startPage + 1 < maxVisible) {
    startPage = Math.max(1, endPage - maxVisible + 1)
  }
  for (let i = startPage; i <= endPage; i += 1) pages.push(i)

  return (
    <div className="employees-pagination" style={{ padding: '14px 20px', marginTop: 0, borderTop: '1px solid var(--gray-100)' }}>
      <div className="employees-pagination-info">
        Showing {start}–{end} of {totalCount} users
      </div>
      <div className="employees-pagination-controls">
        <button
          type="button"
          className="btn btn-outline btn-sm employees-page-btn"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <i className="fa-solid fa-chevron-left" aria-hidden="true" />
          Prev
        </button>
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            className={`btn btn-outline btn-sm employees-page-btn${p === page ? ' active' : ''}`}
            onClick={() => onPageChange(p)}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          className="btn btn-outline btn-sm employees-page-btn"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <i className="fa-solid fa-chevron-right" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

function SalaryFields({ form, setForm, showPreview = false }) {
  const preview = useMemo(
    () => getSalaryPreview({
      basicSalary: form.basicSalary,
      houseRentAllowance: form.houseRentAllowance,
      medicalAllowance: form.medicalAllowance,
      transportAllowance: form.transportAllowance,
      otherAllowance: form.otherAllowance,
    }),
    [form.basicSalary, form.houseRentAllowance, form.medicalAllowance, form.transportAllowance, form.otherAllowance],
  )

  return (
    <div className="salary-block">
      <div className="salary-block-title">Monthly Salary (PKR)</div>
      <div className="form-grid-3">
        {[
          ['basicSalary', 'Basic'],
          ['houseRentAllowance', 'House Rent'],
          ['medicalAllowance', 'Medical'],
          ['transportAllowance', 'Transport'],
          ['otherAllowance', 'Other'],
        ].map(([field, label]) => (
          <div key={field} className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">{label}</label>
            <input
              type="number"
              min="0"
              className="form-control"
              value={form[field]}
              onChange={(e) => setForm((prev) => ({ ...prev, [field]: e.target.value }))}
            />
          </div>
        ))}
      </div>
      {showPreview && (
        <div className="salary-preview-row">
          <span>Gross: <strong>{formatMoney(preview.gross)}</strong></span>
          <span>Tax/mo: <strong>{formatMoney(preview.taxMon)}</strong></span>
          <span>PF: <strong>{formatMoney(preview.pf)}</strong></span>
          <span>Net: <strong style={{ color: 'var(--primary)' }}>{formatMoney(preview.net)}</strong></span>
        </div>
      )}
    </div>
  )
}

export default function UserManagementPage() {
  const [data, setData] = useState(null)
  const [formData, setFormData] = useState(null)
  const [filters, setFilters] = useState({ search: '', companyId: '', role: '', status: '' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [showAdd, setShowAdd] = useState(false)
  const [editUser, setEditUser] = useState(null)
  const [form, setForm] = useState(EMPTY_USER)
  const [saving, setSaving] = useState(false)
  const [pendingEditId, setPendingEditId] = useState(getEditFromQuery)
  const [page, setPage] = useState(1)

  const loadUsers = useCallback(async (activeFilters) => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchManagedUsers({
        search: activeFilters.search || undefined,
        companyId: activeFilters.companyId ? Number(activeFilters.companyId) : undefined,
        role: activeFilters.role || undefined,
        status: activeFilters.status || undefined,
      })
      setData(result)
    } catch (err) {
      setError(err.message || 'Failed to load users.')
    } finally {
      setLoading(false)
    }
  }, [])

  const loadFormData = useCallback(async (companyId) => {
    try {
      const result = await fetchUserManagementFormData(
        companyId ? Number(companyId) : undefined,
      )
      setFormData(result)
    } catch {
      setFormData(null)
    }
  }, [])

  useEffect(() => {
    loadFormData()
  }, [loadFormData])

  useEffect(() => {
    loadUsers(filters)
    setPage(1)
  }, [loadUsers, filters])

  useEffect(() => {
    if (form.companyId) {
      loadFormData(form.companyId)
    }
  }, [form.companyId, loadFormData, showAdd, editUser])

  const filteredDepartments = useMemo(() => {
    if (!formData?.departments?.length || !form.companyId) return []
    const cid = Number(form.companyId)
    return formData.departments.filter((d) => d.companyId === cid)
  }, [formData, form.companyId])

  function openEditModal(user) {
    setEditUser(user)
    setForm({
      companyId: user.companyId ? String(user.companyId) : '',
      departmentId: user.departmentId ? String(user.departmentId) : '',
      name: user.name || '',
      email: user.email || '',
      password: '',
      role: user.role || 'employee',
      designation: user.designation || '',
      phone: user.phone || '',
      cnic: user.cnic || '',
      dateOfJoining: user.dateOfJoining ? String(user.dateOfJoining).slice(0, 10) : '',
      basicSalary: String(user.basicSalary ?? 0),
      houseRentAllowance: String(user.houseRentAllowance ?? 0),
      medicalAllowance: String(user.medicalAllowance ?? 0),
      transportAllowance: String(user.transportAllowance ?? 0),
      otherAllowance: String(user.otherAllowance ?? 0),
      status: user.status || 'active',
    })
  }

  useEffect(() => {
    if (!pendingEditId || !data?.users?.length) return
    const target = data.users.find((u) => u.id === pendingEditId)
    if (target) {
      openEditModal(target)
      setPendingEditId(null)
    }
  }, [pendingEditId, data])

  function openAddModal() {
    setForm({
      ...EMPTY_USER,
      companyId: formData?.companies?.[0]?.id ? String(formData.companies[0].id) : '',
    })
    setShowAdd(true)
  }

  function buildPayload(includeStatus) {
    return {
      companyId: Number(form.companyId),
      departmentId: form.departmentId ? Number(form.departmentId) : null,
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password || undefined,
      role: form.role,
      designation: form.designation.trim() || null,
      phone: form.phone.trim() || null,
      cnic: form.cnic.trim() || null,
      dateOfJoining: form.dateOfJoining || null,
      basicSalary: Number(form.basicSalary) || 0,
      houseRentAllowance: Number(form.houseRentAllowance) || 0,
      medicalAllowance: Number(form.medicalAllowance) || 0,
      transportAllowance: Number(form.transportAllowance) || 0,
      otherAllowance: Number(form.otherAllowance) || 0,
      ...(includeStatus ? { status: form.status } : {}),
    }
  }

  async function handleCreate(event) {
    event.preventDefault()
    if (!form.name.trim() || !form.email.trim() || !form.companyId) return
    setSaving(true)
    try {
      const result = await createManagedUser(buildPayload(false))
      setToast({ message: result.message, type: 'success' })
      setShowAdd(false)
      await loadUsers(filters)
    } catch (err) {
      setToast({ message: err.message || 'Failed to add user.', type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  async function handleUpdate(event) {
    event.preventDefault()
    if (!editUser || !form.name.trim() || !form.email.trim() || !form.companyId) return
    setSaving(true)
    try {
      const result = await updateManagedUser(editUser.id, buildPayload(true))
      setToast({ message: result.message, type: 'success' })
      setEditUser(null)
      const url = new URL(window.location.href)
      url.searchParams.delete('edit')
      window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}`)
      await loadUsers(filters)
    } catch (err) {
      setToast({ message: err.message || 'Failed to update user.', type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  async function handleToggle(user) {
    if (!window.confirm('Toggle status?')) return
    try {
      const result = await toggleManagedUserStatus(user.id)
      setToast({ message: result.message, type: 'success' })
      await loadUsers(filters)
    } catch (err) {
      setToast({ message: err.message || 'Failed to toggle status.', type: 'error' })
    }
  }

  async function handleDelete(user) {
    if (!window.confirm('Permanently delete this user and all their data?')) return
    try {
      const result = await deleteManagedUser(user.id)
      setToast({ message: result.message, type: 'success' })
      await loadUsers(filters)
    } catch (err) {
      setToast({ message: err.message || 'Failed to delete user.', type: 'error' })
    }
  }

  function handleFilterSubmit(event) {
    event.preventDefault()
    const fd = new FormData(event.currentTarget)
    setFilters({
      search: fd.get('search')?.toString() ?? '',
      companyId: fd.get('companyId')?.toString() ?? '',
      role: fd.get('role')?.toString() ?? '',
      status: fd.get('status')?.toString() ?? '',
    })
  }

  function clearFilters() {
    setFilters({ search: '', companyId: '', role: '', status: '' })
    const url = new URL(window.location.href)
    url.search = ''
    window.history.replaceState(window.history.state, '', `${url.pathname}`)
  }

  function UserFormFields({ showStatus = false, showPreview = false }) {
    return (
      <div className="emp-modal-body">
        <div className="info-banner">
          <i className="fa-solid fa-circle-info" aria-hidden="true" /> As Super Admin you can create users for any company with any role.
        </div>
        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">Company <span className="req">*</span></label>
            <select className="form-select" value={form.companyId} onChange={(e) => setForm({ ...form, companyId: e.target.value, departmentId: '' })} required>
              <option value="">Select Company</option>
              {(formData?.companies ?? []).map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Department</label>
            <select className="form-select" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
              <option value="">{showStatus ? 'No Department' : 'Select Department'}</option>
              {filteredDepartments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Full Name <span className="req">*</span></label>
            <input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Email <span className="req">*</span></label>
            <input type="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">
              {showStatus ? 'New Password' : 'Password'}
              {showStatus && <span className="text-muted"> (blank = keep)</span>}
              {!showStatus && <span className="req"> *</span>}
            </label>
            <input
              type="password"
              className="form-control"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder={showStatus ? 'Leave blank to keep' : 'Min 6 chars'}
              required={!showStatus}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Role <span className="req">*</span></label>
            <select className="form-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {ROLE_OPTIONS.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Designation</label>
            <input className="form-control" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} placeholder="e.g. Senior Developer" />
          </div>
          <div className="form-group">
            <label className="form-label">Phone</label>
            <input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">CNIC</label>
            <input className="form-control" value={form.cnic} onChange={(e) => setForm({ ...form, cnic: e.target.value })} placeholder="XXXXX-XXXXXXX-X" />
          </div>
          <div className="form-group">
            <label className="form-label">Date of Joining</label>
            <input type="date" className="form-control" value={form.dateOfJoining} onChange={(e) => setForm({ ...form, dateOfJoining: e.target.value })} />
          </div>
          {showStatus && (
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          )}
        </div>
        <SalaryFields form={form} setForm={setForm} showPreview={showPreview} />
      </div>
    )
  }

  const users = data?.users ?? []
  const stats = data?.stats
  const hasFilters = filters.search || filters.companyId || filters.role || filters.status
  const totalPages = Math.max(1, Math.ceil(users.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageUsers = users.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
  const carryOverCompany = safePage > 1 ? users[(safePage - 1) * PAGE_SIZE - 1]?.companyName : null
  let prevCompany = carryOverCompany ?? null

  return (
    <div className="user-mgmt-page admin-page">
      <div className="section-header mb-3">
        <div>
          <h2>User Management</h2>
          <p className="text-muted text-sm mt-1">Manage all users across every company from one place</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          <i className="fa-solid fa-user-plus" aria-hidden="true" /> Add User
        </button>
      </div>

      {stats && (
        <div className="stats-grid mb-3">
          <div className="stat-card"><div className="stat-icon blue"><i className="fa-solid fa-users" aria-hidden="true" /></div><div className="stat-label">Total Users</div><div className="stat-value">{stats.total}</div></div>
          <div className="stat-card"><div className="stat-icon green"><i className="fa-solid fa-circle-check" aria-hidden="true" /></div><div className="stat-label">Active</div><div className="stat-value">{stats.active}</div></div>
          <div className="stat-card"><div className="stat-icon teal"><i className="fa-solid fa-user-shield" aria-hidden="true" /></div><div className="stat-label">Admins / HR</div><div className="stat-value">{stats.adminsAndHr}</div></div>
          <div className="stat-card"><div className="stat-icon amber"><i className="fa-solid fa-id-badge" aria-hidden="true" /></div><div className="stat-label">Employees</div><div className="stat-value">{stats.employees}</div></div>
        </div>
      )}

      <form className="admin-filter-bar" onSubmit={handleFilterSubmit} key={`${filters.search}-${filters.companyId}-${filters.role}-${filters.status}`}>
        <div>
          <label className="form-label">Search</label>
          <input name="search" className="form-control" placeholder="Name, email, designation…" defaultValue={filters.search} />
        </div>
        <div>
          <label className="form-label">Company</label>
          <select name="companyId" className="form-select" defaultValue={filters.companyId}>
            <option value="">All Companies</option>
            {(formData?.companies ?? []).map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="form-label">Role</label>
          <select name="role" className="form-select" defaultValue={filters.role}>
            <option value="">All Roles</option>
            {ROLE_OPTIONS.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="form-label">Status</label>
          <select name="status" className="form-select" defaultValue={filters.status}>
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        <div className="admin-filter-actions">
          <button type="submit" className="btn btn-primary">
            <i className="fa-solid fa-magnifying-glass" aria-hidden="true" /> Filter
          </button>
          <button type="button" className="btn btn-outline" onClick={clearFilters}>Reset</button>
        </div>
      </form>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <div className="text-muted">Loading users…</div>}

      {!loading && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--gray-100)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <span className="text-muted text-sm">{users.length} user{users.length !== 1 ? 's' : ''} found</span>
            {hasFilters && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
                <i className="fa-solid fa-xmark" aria-hidden="true" /> Clear filters
              </button>
            )}
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Company</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Basic Salary</th>
                  <th>Joined</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pageUsers.map((u) => {
                  const showCompanyHeader = !filters.companyId && u.companyName !== prevCompany
                  if (showCompanyHeader) prevCompany = u.companyName
                  return (
                    <Fragment key={u.id}>
                      {showCompanyHeader && (
                        <tr>
                          <td colSpan={8} className="user-row-company">
                            <i className="fa-solid fa-building" aria-hidden="true" style={{ marginRight: 6 }} />
                            {u.companyName}
                          </td>
                        </tr>
                      )}
                      <tr>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: 'var(--primary)', flexShrink: 0 }}>
                              {getInitials(u.name)}
                            </div>
                            <div>
                              <div style={{ fontWeight: 500 }}>{u.name}</div>
                              <div style={{ fontSize: 11.5, color: 'var(--gray-400)' }}>{u.email}</div>
                              {u.designation && <div style={{ fontSize: 11, color: 'var(--gray-400)' }}>{u.designation}</div>}
                            </div>
                          </div>
                        </td>
                        <td style={{ fontSize: 13 }}>{u.companyName || '—'}</td>
                        <td><RoleBadge role={u.role} /></td>
                        <td>{u.departmentName || '—'}</td>
                        <td className="mono-cell">{u.basicSalary > 0 ? formatMoney(u.basicSalary) : '—'}</td>
                        <td style={{ fontSize: 12.5 }}>{u.dateOfJoining ? formatDate(u.dateOfJoining) : '—'}</td>
                        <td>
                          <span className={`badge ${u.status === 'active' ? 'badge-green' : 'badge-red'}`}>
                            {u.status ? u.status.charAt(0).toUpperCase() + u.status.slice(1) : '—'}
                          </span>
                        </td>
                        <td>
                          <div className="admin-table-actions">
                            <button type="button" className="btn btn-outline btn-xs" onClick={() => openEditModal(u)}>
                              <i className="fa-solid fa-pen" aria-hidden="true" /> Edit
                            </button>
                            <button type="button" className={`btn btn-xs ${u.status === 'active' ? 'btn-warning' : 'btn-success'}`} onClick={() => handleToggle(u)}>
                              {u.status === 'active' ? 'Deactivate' : 'Activate'}
                            </button>
                            <button type="button" className="btn btn-danger btn-xs" onClick={() => handleDelete(u)} title="Delete">
                              <i className="fa-solid fa-trash" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    </Fragment>
                  )
                })}
                {!users.length && (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: 36, color: 'var(--gray-400)' }}>
                      <i className="fa-solid fa-users-slash" style={{ fontSize: 32, display: 'block', marginBottom: 10 }} aria-hidden="true" />
                      No users match your filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            page={safePage}
            pageSize={PAGE_SIZE}
            totalCount={users.length}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </div>
      )}

      <AdminModal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        title="Add New User"
        maxWidth={680}
        footer={(
          <>
            <button type="button" className="btn btn-outline" onClick={() => setShowAdd(false)}>Cancel</button>
            <button type="submit" form="add-user-form" className="btn btn-primary" disabled={saving}>
              <i className="fa-solid fa-user-plus" aria-hidden="true" /> {saving ? 'Saving…' : 'Add User'}
            </button>
          </>
        )}
      >
        <form id="add-user-form" onSubmit={handleCreate}>
          <UserFormFields showPreview />
        </form>
      </AdminModal>

      <AdminModal
        open={!!editUser}
        onClose={() => {
          setEditUser(null)
          const url = new URL(window.location.href)
          url.searchParams.delete('edit')
          window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}`)
        }}
        title="Edit User"
        maxWidth={680}
        footer={(
          <>
            <button type="button" className="btn btn-outline" onClick={() => setEditUser(null)}>Cancel</button>
            <button type="submit" form="edit-user-form" className="btn btn-primary" disabled={saving}>
              <i className="fa-solid fa-floppy-disk" aria-hidden="true" /> {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </>
        )}
      >
        <form id="edit-user-form" onSubmit={handleUpdate}>
          <UserFormFields showStatus />
        </form>
      </AdminModal>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  )
}
