import { useCallback, useEffect, useState } from 'react'
import AdminModal from '../components/AdminModal'
import EmployeeAddModal from '../components/EmployeeAddModal'
import Toast from '../components/Toast'
import { getUploadUrl } from '../config/api'
import {
  createCompany,
  deleteCompany,
  fetchCompaniesAdmin,
  fetchCompanyDetail,
  quickAddDepartment,
  updateCompany,
} from '../services/companiesAdminApi'
import { formatMoney } from '../utils/formatters'
import { getInitials } from '../utils/roles'
import { getRoleLabel } from '../utils/roleLabels'
import '../styles/admin-pages.css'
import '../styles/attendance-calendar.css'
import '../styles/dashboard.css'
import '../styles/employees.css'

const EMPTY_FORM = {
  name: '',
  address: '',
  phone: '',
  email: '',
  website: '',
  regNo: '',
  ntn: '',
  industry: '',
}

const STAT_BOXES = [
  ['activeEmployees', 'Active Emp', '#1a56db', '#ebf0ff'],
  ['presentToday', 'Present Today', '#057a55', '#e3faf0'],
  ['pendingLeaves', 'Pending Leaves', '#b45309', '#fef3c7'],
  ['payrollsThisMonth', 'Payrolls/Month', '#0891b2', '#e0f7fa'],
]

const QUICK_ACTIONS = [
  { page: 'attendance_calendar', icon: 'fa-clock', color: '#1a56db', bg: '#ebf0ff', title: 'Attendance', sub: 'View & edit records' },
  { page: 'leaves_admin', icon: 'fa-calendar-days', color: '#057a55', bg: '#e3faf0', title: 'Leave Requests', sub: 'Approve / reject' },
  { page: 'disputes_admin', icon: 'fa-triangle-exclamation', color: '#b45309', bg: '#fef3c7', title: 'Disputes', sub: 'Resolve tickets' },
  { page: 'payroll', icon: 'fa-money-check-dollar', color: '#0891b2', bg: '#e0f7fa', title: 'Payroll', sub: 'Generate payslips' },
]

function getViewFromQuery() {
  const view = Number(new URLSearchParams(window.location.search).get('view'))
  return Number.isFinite(view) && view > 0 ? view : null
}

function syncViewQuery(companyId) {
  const url = new URL(window.location.href)
  if (companyId) url.searchParams.set('view', String(companyId))
  else url.searchParams.delete('view')
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}`)
}

function RoleChip({ role }) {
  const chips = {
    companyadmin: 'chip-cadmin',
    hr: 'chip-hr',
    finance: 'chip-finance',
    employee: 'chip-emp',
  }
  const cls = chips[role] ?? 'chip-emp'
  return <span className={`role-chip ${cls}`}>{getRoleLabel(role)}</span>
}

export default function CompaniesPage({ user, onNavigate }) {
  const [companies, setCompanies] = useState([])
  const [selectedId, setSelectedId] = useState(getViewFromQuery)
  const [detail, setDetail] = useState(null)
  const [activeTab, setActiveTab] = useState('users')
  const [loading, setLoading] = useState(true)
  const [detailLoading, setDetailLoading] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [showAdd, setShowAdd] = useState(false)
  const [showEdit, setShowEdit] = useState(false)
  const [showAddEmployee, setShowAddEmployee] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [logoFile, setLogoFile] = useState(null)
  const [deptName, setDeptName] = useState('')
  const [deptDesc, setDeptDesc] = useState('')

  const loadCompanies = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchCompaniesAdmin()
      setCompanies(result.companies ?? [])
    } catch (err) {
      setError(err.message || 'Failed to load companies.')
    } finally {
      setLoading(false)
    }
  }, [])

  const loadDetail = useCallback(async (companyId) => {
    if (!companyId) {
      setDetail(null)
      return
    }
    setDetailLoading(true)
    try {
      const result = await fetchCompanyDetail(companyId)
      setDetail(result)
    } catch (err) {
      setToast({ message: err.message || 'Failed to load company.', type: 'error' })
      setDetail(null)
    } finally {
      setDetailLoading(false)
    }
  }, [])

  useEffect(() => {
    loadCompanies()
  }, [loadCompanies])

  useEffect(() => {
    loadDetail(selectedId)
    syncViewQuery(selectedId)
  }, [selectedId, loadDetail])

  function selectCompany(id) {
    setSelectedId(id)
    setActiveTab('users')
  }

  function openAddModal() {
    setForm(EMPTY_FORM)
    setLogoFile(null)
    setShowAdd(true)
  }

  function openEditModal() {
    if (!detail?.company) return
    const c = detail.company
    setForm({
      name: c.name || '',
      address: c.address || '',
      phone: c.phone || '',
      email: c.email || '',
      website: c.website || '',
      regNo: c.regNo || '',
      ntn: c.ntn || '',
      industry: c.industry || '',
    })
    setLogoFile(null)
    setShowEdit(true)
  }

  function buildFormData(data) {
    const fd = new FormData()
    Object.entries(data).forEach(([key, value]) => {
      if (value != null && value !== '') fd.append(key, value)
    })
    if (logoFile) fd.append('logo', logoFile)
    return fd
  }

  async function handleCreate(event) {
    event.preventDefault()
    if (!form.name.trim()) return
    setSaving(true)
    try {
      const result = await createCompany(buildFormData(form))
      setToast({ message: result.message, type: 'success' })
      setShowAdd(false)
      await loadCompanies()
      if (result.id) selectCompany(result.id)
    } catch (err) {
      setToast({ message: err.message || 'Failed to add company.', type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  async function handleUpdate(event) {
    event.preventDefault()
    if (!selectedId || !form.name.trim()) return
    setSaving(true)
    try {
      const payload = { ...form, currentLogo: detail?.company?.logo || '' }
      const result = await updateCompany(selectedId, buildFormData(payload))
      setToast({ message: result.message, type: 'success' })
      setShowEdit(false)
      await loadCompanies()
      await loadDetail(selectedId)
    } catch (err) {
      setToast({ message: err.message || 'Failed to update company.', type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!selectedId) return
    if (!window.confirm('Delete this company?')) return
    try {
      const result = await deleteCompany(selectedId)
      setToast({ message: result.message, type: 'success' })
      setSelectedId(null)
      setDetail(null)
      syncViewQuery(null)
      await loadCompanies()
    } catch (err) {
      setToast({ message: err.message || 'Failed to delete company.', type: 'error' })
    }
  }

  async function handleQuickDept(event) {
    event.preventDefault()
    if (!selectedId || !deptName.trim()) return
    setSaving(true)
    try {
      const result = await quickAddDepartment({
        companyId: selectedId,
        name: deptName.trim(),
        description: deptDesc.trim() || null,
      })
      setToast({ message: result.message, type: 'success' })
      setDeptName('')
      setDeptDesc('')
      await loadDetail(selectedId)
      await loadCompanies()
    } catch (err) {
      setToast({ message: err.message || 'Failed to add department.', type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  function goToUserEdit(userId) {
    const url = new URL(window.location.href)
    url.pathname = '/user-management'
    url.search = `?edit=${userId}`
    window.history.pushState({ pageId: 'user_management' }, '', `${url.pathname}${url.search}`)
    onNavigate?.('user_management')
  }

  function CompanyFormFields({ showLogoPreview = false }) {
    return (
      <div className="emp-modal-body">
        <div className="form-grid-2">
          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label">Company Name <span className="req">*</span></label>
            <input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="e.g. TechCorp Pakistan" />
          </div>
          <div className="form-group">
            <label className="form-label">Industry</label>
            <input className="form-control" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} placeholder="Technology, Manufacturing…" />
          </div>
          <div className="form-group">
            <label className="form-label">Registration No.</label>
            <input className="form-control" value={form.regNo} onChange={(e) => setForm({ ...form, regNo: e.target.value })} placeholder="SECP / CNIC Reg #" />
          </div>
          <div className="form-group">
            <label className="form-label">NTN</label>
            <input className="form-control" value={form.ntn} onChange={(e) => setForm({ ...form, ntn: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Phone</label>
            <input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input type="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Website</label>
            <input type="url" className="form-control" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://" />
          </div>
          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label">Address</label>
            <textarea className="form-control" rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label">Company Logo</label>
            {showLogoPreview && detail?.company?.logo && (
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
                <img src={getUploadUrl(detail.company.logo)} alt="" style={{ height: 48, borderRadius: 'var(--radius)', border: '1px solid var(--gray-200)', padding: 4, background: '#fff' }} />
                <span style={{ fontSize: 12, color: 'var(--gray-500)', marginLeft: 8 }}>Current logo</span>
              </div>
            )}
            <input type="file" className="form-control" accept="image/jpeg,image/png,image/gif,image/webp" onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)} />
            <div className="form-hint">
              {showLogoPreview ? 'Leave empty to keep current logo. Upload a new file to replace it.' : 'Optional. JPG, PNG, GIF or WebP. Shown on payslips and employee profiles.'}
            </div>
          </div>
        </div>
      </div>
    )
  }

  const company = detail?.company
  const stats = detail?.stats
  const departments = detail?.departments ?? []
  const users = detail?.users ?? []

  return (
    <div className="companies-page admin-page">
      <div className="section-header mb-3">
        <div>
          <h2>{companies.length} Companies</h2>
          <p className="text-muted text-sm mt-1">Click a company to view its users, departments and HR data</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          <i className="fa-solid fa-plus" aria-hidden="true" /> Add Company
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <div className="text-muted">Loading companies…</div>}

      {!loading && (
        <div className="two-col">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {companies.map((c) => (
              <div
                key={c.id}
                className={`co-card${selectedId === c.id ? ' selected' : ''}`}
                onClick={() => selectCompany(c.id)}
                onKeyDown={(e) => e.key === 'Enter' && selectCompany(c.id)}
                role="button"
                tabIndex={0}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 42, height: 42, borderRadius: 10, background: selectedId === c.id ? 'var(--primary)' : 'var(--gray-800)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#fff', fontSize: 15, flexShrink: 0 }}>
                    {getInitials(c.name)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--gray-500)' }}>{c.industry || 'No industry'}</div>
                  </div>
                  {selectedId === c.id && (
                    <i className="fa-solid fa-chevron-right" style={{ color: 'var(--primary)', fontSize: 11 }} aria-hidden="true" />
                  )}
                </div>
                <div style={{ display: 'flex', gap: 14, marginTop: 10, paddingTop: 8, borderTop: '1px solid var(--gray-100)', fontSize: 12, color: 'var(--gray-500)' }}>
                  <span><i className="fa-solid fa-users" style={{ color: 'var(--gray-400)', marginRight: 3 }} aria-hidden="true" /> {c.employeeCount} employees</span>
                  <span><i className="fa-solid fa-sitemap" style={{ color: 'var(--gray-400)', marginRight: 3 }} aria-hidden="true" /> {c.departmentCount} depts</span>
                  <span><i className="fa-solid fa-user-shield" style={{ color: 'var(--gray-400)', marginRight: 3 }} aria-hidden="true" /> {c.adminCount} admins</span>
                </div>
              </div>
            ))}
            {!companies.length && (
              <div className="card" style={{ textAlign: 'center', padding: 32, color: 'var(--gray-400)' }}>
                <i className="fa-solid fa-building" style={{ fontSize: 32, display: 'block', marginBottom: 10 }} aria-hidden="true" />
                No companies yet.
              </div>
            )}
          </div>

          <div>
            {!selectedId && (
              <div className="card select-company-card">
                <i className="fa-solid fa-hand-pointer" style={{ fontSize: 42, display: 'block', marginBottom: 14 }} aria-hidden="true" />
                <div style={{ fontSize: 15, fontWeight: 500, color: 'var(--gray-600)' }}>Select a company</div>
                <div className="text-sm mt-1">Click any company on the left to see its full details</div>
              </div>
            )}
            {selectedId && detailLoading && <div className="text-muted">Loading company details…</div>}
            {selectedId && !detailLoading && company && (
              <>
                <div className="card mb-2">
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      {company.logo ? (
                        <img src={getUploadUrl(company.logo)} alt="" style={{ width: 54, height: 54, borderRadius: 12, objectFit: 'contain' }} />
                      ) : (
                        <div style={{ width: 54, height: 54, borderRadius: 12, background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 700, color: '#fff' }}>
                          {getInitials(company.name)}
                        </div>
                      )}
                      <div>
                        <div style={{ fontSize: 19, fontWeight: 700 }}>{company.name}</div>
                        <div style={{ fontSize: 13, color: 'var(--gray-500)' }}>
                          {company.industry}
                          {company.regNo ? ` · Reg# ${company.regNo}` : ''}
                          {company.ntn ? ` · NTN ${company.ntn}` : ''}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={openEditModal}>
                        <i className="fa-solid fa-pen" aria-hidden="true" /> Edit
                      </button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={handleDelete}>
                        <i className="fa-solid fa-trash" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginTop: 16 }}>
                    {STAT_BOXES.map(([key, label, color, bg]) => (
                      <div key={key} className="co-stat-box" style={{ background: bg }}>
                        <div className="co-stat-value" style={{ color }}>{stats?.[key] ?? 0}</div>
                        <div className="co-stat-label">{label}</div>
                      </div>
                    ))}
                  </div>

                  <div className="co-contact-row">
                    {[
                      ['fa-location-dot', company.address],
                      ['fa-phone', company.phone],
                      ['fa-envelope', company.email],
                      ['fa-globe', company.website],
                    ].filter(([, val]) => val).map(([icon, val]) => (
                      <span key={icon}>
                        <i className={`fa-solid ${icon}`} style={{ color: 'var(--gray-400)', marginRight: 5 }} aria-hidden="true" />
                        {val}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                  <div className="tab-bar">
                    <button type="button" className={`tab-btn${activeTab === 'users' ? ' active' : ''}`} onClick={() => setActiveTab('users')}>
                      <i className="fa-solid fa-users" aria-hidden="true" /> Users ({users.length})
                    </button>
                    <button type="button" className={`tab-btn${activeTab === 'depts' ? ' active' : ''}`} onClick={() => setActiveTab('depts')}>
                      <i className="fa-solid fa-sitemap" aria-hidden="true" /> Departments ({departments.length})
                    </button>
                    <button type="button" className={`tab-btn${activeTab === 'actions' ? ' active' : ''}`} onClick={() => setActiveTab('actions')}>
                      <i className="fa-solid fa-bolt" aria-hidden="true" /> Quick Actions
                    </button>
                  </div>

                  <div className={`tab-panel${activeTab === 'users' ? ' active' : ''}`} style={{ padding: 0 }}>
                    <div className="tab-panel-users-header">
                      <span className="text-sm text-muted">All users belonging to this company</span>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowAddEmployee(true)}>
                        <i className="fa-solid fa-plus" aria-hidden="true" /> Add Employee
                      </button>
                    </div>
                    <div className="table-wrap">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>User</th>
                            <th>Role</th>
                            <th>Department</th>
                            <th>Salary</th>
                            <th>Status</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {users.map((u) => (
                            <tr key={u.id}>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                                  <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: 'var(--primary)', flexShrink: 0 }}>
                                    {getInitials(u.name)}
                                  </div>
                                  <div>
                                    <div style={{ fontWeight: 500, fontSize: 13 }}>{u.name}</div>
                                    <div style={{ fontSize: 11, color: 'var(--gray-400)' }}>{u.email}</div>
                                  </div>
                                </div>
                              </td>
                              <td><RoleChip role={u.role} /></td>
                              <td>{u.departmentName || '—'}</td>
                              <td className="mono-cell">{u.basicSalary > 0 ? formatMoney(u.basicSalary) : '—'}</td>
                              <td>
                                <span className={`badge ${u.status === 'active' ? 'badge-green' : 'badge-red'}`}>
                                  {u.status ? u.status.charAt(0).toUpperCase() + u.status.slice(1) : '—'}
                                </span>
                              </td>
                              <td>
                                <div className="admin-table-actions">
                                  <button type="button" className="btn btn-outline btn-xs" title="Edit" onClick={() => goToUserEdit(u.id)}>
                                    <i className="fa-solid fa-pen" aria-hidden="true" />
                                  </button>
                                  <button type="button" className="btn btn-ghost btn-xs" title="Payslips" onClick={() => onNavigate?.('payroll')}>
                                    <i className="fa-solid fa-file-invoice-dollar" aria-hidden="true" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                          {!users.length && (
                            <tr>
                              <td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--gray-400)' }}>
                                No users found for this company.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className={`tab-panel${activeTab === 'depts' ? ' active' : ''}`} style={{ padding: '16px 18px' }}>
                    {!departments.length && (
                      <div style={{ textAlign: 'center', padding: '20px 0 12px' }}>
                        <i className="fa-solid fa-sitemap" style={{ fontSize: 32, color: 'var(--gray-300)', display: 'block', marginBottom: 10 }} aria-hidden="true" />
                        <div style={{ fontWeight: 500, color: 'var(--gray-600)', marginBottom: 4 }}>No departments yet</div>
                        <div style={{ fontSize: 13, color: 'var(--gray-400)', marginBottom: 16 }}>Add a department to start organizing employees</div>
                      </div>
                    )}
                    {departments.length > 0 && (
                      <div className="dept-grid">
                        {departments.map((d) => (
                          <div key={d.id} className="dept-card-item">
                            <div style={{ fontWeight: 600, fontSize: 13.5 }}>{d.name}</div>
                            {d.description && <div style={{ fontSize: 12, color: 'var(--gray-500)', marginTop: 3 }}>{d.description}</div>}
                            <div style={{ fontSize: 12, color: 'var(--gray-400)', marginTop: 8 }}>
                              <i className="fa-solid fa-users" style={{ marginRight: 3 }} aria-hidden="true" />
                              {d.employeeCount} member{d.employeeCount !== 1 ? 's' : ''}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    <form className="quick-add-dept-form" onSubmit={handleQuickDept}>
                      <div className="quick-add-dept-title">
                        <i className="fa-solid fa-plus" style={{ marginRight: 5 }} aria-hidden="true" />
                        Quick Add Department
                      </div>
                      <div className="quick-add-dept-row">
                        <input className="form-control" placeholder="Department name e.g. Engineering" value={deptName} onChange={(e) => setDeptName(e.target.value)} required style={{ minWidth: 180 }} />
                        <input className="form-control" placeholder="Description (optional)" value={deptDesc} onChange={(e) => setDeptDesc(e.target.value)} style={{ minWidth: 160 }} />
                        <button type="submit" className="btn btn-primary" style={{ flexShrink: 0 }} disabled={saving}>
                          {saving ? 'Adding…' : 'Add'}
                        </button>
                      </div>
                    </form>
                  </div>

                  <div className={`tab-panel${activeTab === 'actions' ? ' active' : ''}`} style={{ padding: 18 }}>
                    <div className="quick-action-grid">
                      {QUICK_ACTIONS.map((action) => (
                        <button
                          key={action.page}
                          type="button"
                          className="quick-action-link"
                          style={{ background: action.bg }}
                          onClick={() => onNavigate?.(action.page)}
                        >
                          <i className={`fa-solid ${action.icon}`} style={{ fontSize: 20, color: action.color, width: 24, textAlign: 'center', flexShrink: 0 }} aria-hidden="true" />
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 13, color: action.color }}>{action.title}</div>
                            <div style={{ fontSize: 12, color: 'var(--gray-600)' }}>{action.sub}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <AdminModal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        title="Add New Company"
        maxWidth={580}
        footer={(
          <>
            <button type="button" className="btn btn-outline" onClick={() => setShowAdd(false)}>Cancel</button>
            <button type="submit" form="company-add-form" className="btn btn-primary" disabled={saving}>
              <i className="fa-solid fa-plus" aria-hidden="true" /> {saving ? 'Saving…' : 'Add Company'}
            </button>
          </>
        )}
      >
        <form id="company-add-form" onSubmit={handleCreate}>
          <CompanyFormFields />
        </form>
      </AdminModal>

      <AdminModal
        open={showEdit}
        onClose={() => setShowEdit(false)}
        title="Edit Company"
        maxWidth={580}
        footer={(
          <>
            <button type="button" className="btn btn-outline" onClick={() => setShowEdit(false)}>Cancel</button>
            <button type="submit" form="company-edit-form" className="btn btn-primary" disabled={saving}>
              <i className="fa-solid fa-floppy-disk" aria-hidden="true" /> {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </>
        )}
      >
        <form id="company-edit-form" onSubmit={handleUpdate}>
          <CompanyFormFields showLogoPreview />
        </form>
      </AdminModal>

      <EmployeeAddModal
        open={showAddEmployee}
        user={user}
        initialCompanyId={selectedId}
        onClose={() => setShowAddEmployee(false)}
        onCreated={(message) => {
          setToast({ message, type: 'success' })
          loadDetail(selectedId)
          loadCompanies()
        }}
      />

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  )
}
