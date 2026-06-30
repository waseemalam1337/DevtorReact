import { useCallback, useEffect, useMemo, useState } from 'react'
import CompanyLogoPreview from '../components/CompanyLogoPreview'
import Toast from '../components/Toast'
import {
  addCompanyDepartment,
  addCompanyUser,
  deleteCompanyDepartment,
  fetchCompanySettings,
  toggleCompanyUserStatus,
  updateCompanyProfile,
  updateCompanyUser,
} from '../services/companySettingsApi'
import { formatMoney, getCompanyAbbrev } from '../utils/formatters'
import { getInitials, hasRole } from '../utils/roles'
import { canViewPage } from '../utils/permissions'
import { getRoleLabel, setRoleLabels } from '../utils/roleLabels'
import RoleBadge from '../components/RoleBadge'
import { getSalaryPreview } from '../utils/salaryPreview'
import '../styles/company-settings-page.css'
import '../styles/dashboard.css'

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const WEEKEND_DAYS = [
  { num: 1, name: 'Monday' },
  { num: 2, name: 'Tuesday' },
  { num: 3, name: 'Wednesday' },
  { num: 4, name: 'Thursday' },
  { num: 5, name: 'Friday' },
  { num: 6, name: 'Saturday' },
  { num: 7, name: 'Sunday' },
]

const BREAK_TYPES = [
  { id: 'lunch', label: '☕ Lunch Break' },
  { id: 'short', label: '⏸ Short Break' },
  { id: 'prayer', label: '🕌 Prayer Break' },
  { id: 'other', label: '📌 Other Break' },
]

function SettingsModal({ open, title, onClose, children, footer, small }) {
  if (!open) return null

  return (
    <div className="cs-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`cs-modal${small ? ' cs-modal-sm' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="cs-modal-header">
          <div className="cs-modal-title">{title}</div>
          <button type="button" className="cs-modal-close" onClick={onClose} aria-label="Close">&times;</button>
        </div>
        <div className="cs-modal-body">{children}</div>
        {footer && <div className="cs-modal-footer">{footer}</div>}
      </div>
    </div>
  )
}

function emptySalaryFields() {
  return {
    basicSalary: 0,
    houseRentAllowance: 0,
    medicalAllowance: 0,
    transportAllowance: 0,
    otherAllowance: 0,
  }
}

function getCompanyIdFromUrl() {
  const params = new URLSearchParams(window.location.search)
  return params.get('companyId') || params.get('cid') || ''
}

function syncCompanyIdInUrl(companyId) {
  const url = new URL(window.location.href)
  if (companyId) {
    url.searchParams.set('companyId', companyId)
  } else {
    url.searchParams.delete('companyId')
  }
  const next = `${url.pathname}${url.search}${url.hash}`
  if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== next) {
    window.history.replaceState(window.history.state, '', next)
  }
}

function scopedCompanyId(user, selectedCompanyId) {
  return user?.role === 'superadmin' && selectedCompanyId
    ? Number(selectedCompanyId)
    : null
}

export default function CompanySettingsPage({ user, onUserRefresh }) {
  const canAccess = canViewPage(user, 'company_settings')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [activeTab, setActiveTab] = useState('profile')
  const [selectedCompanyId, setSelectedCompanyId] = useState(() => getCompanyIdFromUrl())
  const [saving, setSaving] = useState(false)

  const [showAddUser, setShowAddUser] = useState(false)
  const [editUser, setEditUser] = useState(null)
  const [showAddDept, setShowAddDept] = useState(false)

  const [profileForm, setProfileForm] = useState(null)
  const [logoFile, setLogoFile] = useState(null)

  const [addUserForm, setAddUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'employee',
    designation: '',
    departmentId: '',
    phone: '',
    cnic: '',
    dateOfJoining: new Date().toISOString().slice(0, 10),
    annualLeaveQuota: 21,
    sickLeaveQuota: 10,
    ...emptySalaryFields(),
  })

  const [editUserForm, setEditUserForm] = useState(null)
  const [addDeptName, setAddDeptName] = useState('')
  const [addDeptDesc, setAddDeptDesc] = useState('')

  const addSalaryPreview = useMemo(
    () => getSalaryPreview(addUserForm),
    [addUserForm],
  )

  const loadSettings = useCallback(async (companyId) => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchCompanySettings(companyId || undefined)
      setData(result)
      if (result.roleLabels?.length) {
        setRoleLabels(result.roleLabels)
      }
      const cid = String(result.companyId)
      setSelectedCompanyId(cid)
      syncCompanyIdInUrl(cid)
      setProfileForm({
        name: result.company.name || '',
        industry: result.company.industry || '',
        regNo: result.company.regNo || '',
        ntn: result.company.ntn || '',
        phone: result.company.phone || '',
        email: result.company.email || '',
        website: result.company.website || '',
        address: result.company.address || '',
        taxYearStartMonth: result.company.taxYearStartMonth || 7,
        deductibleBreaks: [...(result.company.deductibleBreaks || ['lunch'])],
        weekendDays: [...(result.company.weekendDays || [6, 7])],
        logo: result.company.logo || '',
      })
    } catch (err) {
      setError(err.message || 'Failed to load company settings.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!canAccess) return
    const initialCid = getCompanyIdFromUrl()
    loadSettings(initialCid || undefined)
  }, [canAccess, loadSettings])

  useEffect(() => {
    if (window.location.hash === '#users') setActiveTab('users')
  }, [])

  function showToast(message, type = 'success') {
    setToast({ message, type })
  }

  function handleCompanyChange(event) {
    const cid = event.target.value
    setSelectedCompanyId(cid)
    syncCompanyIdInUrl(cid)
    loadSettings(cid)
  }

  async function handleProfileSubmit(event) {
    event.preventDefault()
    if (!profileForm) return

    setSaving(true)
    try {
      const formData = new FormData()
      formData.append('Name', profileForm.name)
      formData.append('Industry', profileForm.industry)
      formData.append('RegNo', profileForm.regNo)
      formData.append('Ntn', profileForm.ntn)
      formData.append('Phone', profileForm.phone)
      formData.append('Email', profileForm.email)
      formData.append('Website', profileForm.website)
      formData.append('Address', profileForm.address)
      formData.append('TaxYearStartMonth', String(profileForm.taxYearStartMonth))
      profileForm.deductibleBreaks.forEach((b) => formData.append('DeductibleBreaks', b))
      profileForm.weekendDays.forEach((d) => formData.append('WeekendDays', String(d)))
      if (user?.role === 'superadmin' && selectedCompanyId) {
        formData.append('CompanyId', selectedCompanyId)
      }
      if (logoFile) formData.append('logo', logoFile)

      await updateCompanyProfile(formData)
      showToast('Company profile updated.')
      setLogoFile(null)
      await loadSettings(selectedCompanyId)
      if (onUserRefresh) await onUserRefresh()
    } catch (err) {
      showToast(err.message || 'Failed to update profile.', 'error')
    } finally {
      setSaving(false)
    }
  }

  function toggleWeekendDay(num) {
    setProfileForm((prev) => {
      const days = prev.weekendDays.includes(num)
        ? prev.weekendDays.filter((d) => d !== num)
        : [...prev.weekendDays, num].sort((a, b) => a - b)
      return { ...prev, weekendDays: days.length ? days : [6, 7] }
    })
  }

  function toggleBreakType(id) {
    setProfileForm((prev) => {
      const breaks = prev.deductibleBreaks.includes(id)
        ? prev.deductibleBreaks.filter((b) => b !== id)
        : [...prev.deductibleBreaks, id]
      return { ...prev, deductibleBreaks: breaks.length ? breaks : ['lunch'] }
    })
  }

  async function handleAddUser(event) {
    event.preventDefault()
    setSaving(true)
    try {
      const body = {
        name: addUserForm.name,
        email: addUserForm.email,
        password: addUserForm.password,
        role: addUserForm.role,
        designation: addUserForm.designation || null,
        departmentId: addUserForm.departmentId ? Number(addUserForm.departmentId) : null,
        phone: addUserForm.phone || null,
        cnic: addUserForm.cnic || null,
        dateOfJoining: addUserForm.dateOfJoining || null,
        basicSalary: Number(addUserForm.basicSalary) || 0,
        houseRentAllowance: Number(addUserForm.houseRentAllowance) || 0,
        medicalAllowance: Number(addUserForm.medicalAllowance) || 0,
        transportAllowance: Number(addUserForm.transportAllowance) || 0,
        otherAllowance: Number(addUserForm.otherAllowance) || 0,
        annualLeaveQuota: Number(addUserForm.annualLeaveQuota) || 0,
        sickLeaveQuota: Number(addUserForm.sickLeaveQuota) || 0,
      }
      if (user?.role === 'superadmin' && selectedCompanyId) {
        body.companyId = Number(selectedCompanyId)
      }
      const result = await addCompanyUser(body)
      showToast(result.message || 'User added.')
      setShowAddUser(false)
      setAddUserForm({
        name: '',
        email: '',
        password: '',
        role: 'employee',
        designation: '',
        departmentId: '',
        phone: '',
        cnic: '',
        dateOfJoining: new Date().toISOString().slice(0, 10),
        annualLeaveQuota: 21,
        sickLeaveQuota: 10,
        ...emptySalaryFields(),
      })
      await loadSettings(selectedCompanyId)
    } catch (err) {
      showToast(err.message || 'Failed to add user.', 'error')
    } finally {
      setSaving(false)
    }
  }

  function openEditUser(u) {
    setEditUser(u)
    setEditUserForm({
      name: u.name,
      email: u.email,
      password: '',
      role: u.role === 'hr' ? 'hr' : 'employee',
      designation: u.designation || '',
      departmentId: u.departmentId ? String(u.departmentId) : '',
      phone: u.phone || '',
      cnic: u.cnic || '',
      dateOfJoining: u.dateOfJoining || '',
      status: u.status || 'active',
      annualLeaveQuota: u.annualLeaveQuota ?? 21,
      sickLeaveQuota: u.sickLeaveQuota ?? 10,
      basicSalary: u.basicSalary || 0,
      houseRentAllowance: u.houseRentAllowance || 0,
      medicalAllowance: u.medicalAllowance || 0,
      transportAllowance: u.transportAllowance || 0,
      otherAllowance: u.otherAllowance || 0,
      preserveRole: u.role,
    })
  }

  async function handleEditUser(event) {
    event.preventDefault()
    if (!editUser || !editUserForm) return

    setSaving(true)
    try {
      const body = {
        name: editUserForm.name,
        email: editUserForm.email,
        password: editUserForm.password || null,
        role: editUserForm.role,
        companyId: scopedCompanyId(user, selectedCompanyId),
        designation: editUserForm.designation || null,
        departmentId: editUserForm.departmentId ? Number(editUserForm.departmentId) : null,
        phone: editUserForm.phone || null,
        cnic: editUserForm.cnic || null,
        dateOfJoining: editUserForm.dateOfJoining || null,
        status: editUserForm.status,
        basicSalary: Number(editUserForm.basicSalary) || 0,
        houseRentAllowance: Number(editUserForm.houseRentAllowance) || 0,
        medicalAllowance: Number(editUserForm.medicalAllowance) || 0,
        transportAllowance: Number(editUserForm.transportAllowance) || 0,
        otherAllowance: Number(editUserForm.otherAllowance) || 0,
        annualLeaveQuota: Number(editUserForm.annualLeaveQuota) || 0,
        sickLeaveQuota: Number(editUserForm.sickLeaveQuota) || 0,
      }
      const result = await updateCompanyUser(editUser.id, body)
      showToast(result.message || 'User updated.')
      setEditUser(null)
      setEditUserForm(null)
      await loadSettings(selectedCompanyId)
    } catch (err) {
      showToast(err.message || 'Failed to update user.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleStatus(u) {
    if (!window.confirm('Toggle status?')) return
    try {
      const result = await toggleCompanyUserStatus(u.id, scopedCompanyId(user, selectedCompanyId))
      showToast(result.message || 'Status updated.')
      await loadSettings(selectedCompanyId)
    } catch (err) {
      showToast(err.message || 'Failed to toggle status.', 'error')
    }
  }

  async function handleAddDept(event) {
    event.preventDefault()
    setSaving(true)
    try {
      const body = { name: addDeptName, description: addDeptDesc || null }
      if (user?.role === 'superadmin' && selectedCompanyId) {
        body.companyId = Number(selectedCompanyId)
      }
      const result = await addCompanyDepartment(body)
      showToast(result.message || 'Department created.')
      setShowAddDept(false)
      setAddDeptName('')
      setAddDeptDesc('')
      await loadSettings(selectedCompanyId)
    } catch (err) {
      showToast(err.message || 'Failed to add department.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteDept(dept) {
    if (!window.confirm('Delete department?')) return
    try {
      const result = await deleteCompanyDepartment(dept.id, scopedCompanyId(user, selectedCompanyId))
      showToast(result.message || 'Department deleted.')
      await loadSettings(selectedCompanyId)
    } catch (err) {
      showToast(err.message || 'Failed to delete department.', 'error')
    }
  }

  if (!canAccess) {
    return (
      <div className="card" style={{ padding: 24 }}>
        <p className="text-muted">You do not have permission to access company settings.</p>
      </div>
    )
  }

  if (loading && !data) {
    return <div className="text-muted" style={{ padding: 24 }}>Loading company settings…</div>
  }

  if (error && !data) {
    return <div className="text-danger" style={{ padding: 24 }}>{error}</div>
  }

  const company = data?.company

  return (
    <div className="company-settings-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {data?.showCompanySelector && data.companies?.length > 0 && (
        <div className="cs-company-selector">
          <span className="cs-company-selector-label">
            <i className="fa-solid fa-building" style={{ marginRight: 5 }} aria-hidden="true" />
            Viewing:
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
          <span className="cs-company-selector-hint">Select a company to view and edit its settings</span>
        </div>
      )}

      <div className="section-header mb-3">
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 600 }}>Company Settings</h2>
          <p className="text-muted text-sm mt-1">Manage your company profile, users and departments</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="cs-company-header-badge">
            {getCompanyAbbrev(company?.name)}
          </div>
          <div>
            <div style={{ fontWeight: 600 }}>{company?.name}</div>
            <div className="text-muted text-sm">{company?.industry || 'No industry set'}</div>
          </div>
        </div>
      </div>

      <div className="stats-grid mb-3" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="stat-card">
          <div className="stat-icon blue"><i className="fa-solid fa-users" aria-hidden="true" /></div>
          <div className="stat-label">Total Employees</div>
          <div className="stat-value">{data?.stats?.totalEmployees ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><i className="fa-solid fa-circle-check" aria-hidden="true" /></div>
          <div className="stat-label">Active Users</div>
          <div className="stat-value">{data?.stats?.activeUsers ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon teal"><i className="fa-solid fa-user-shield" aria-hidden="true" /></div>
          <div className="stat-label">Admins / HR</div>
          <div className="stat-value">{data?.stats?.adminsHr ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon amber"><i className="fa-solid fa-sitemap" aria-hidden="true" /></div>
          <div className="stat-label">Departments</div>
          <div className="stat-value">{data?.stats?.departments ?? 0}</div>
        </div>
      </div>

      <div className="cs-settings-tabs">
        <button type="button" className={`cs-stab${activeTab === 'profile' ? ' active' : ''}`} onClick={() => setActiveTab('profile')}>
          <i className="fa-solid fa-building" aria-hidden="true" /> Company Profile
        </button>
        <button type="button" className={`cs-stab${activeTab === 'users' ? ' active' : ''}`} onClick={() => setActiveTab('users')}>
          <i className="fa-solid fa-users" aria-hidden="true" /> Users &amp; Roles
        </button>
        <button type="button" className={`cs-stab${activeTab === 'departments' ? ' active' : ''}`} onClick={() => setActiveTab('departments')}>
          <i className="fa-solid fa-sitemap" aria-hidden="true" /> Departments
        </button>
      </div>

      <div className={`cs-spanel${activeTab === 'profile' ? ' active' : ''}`}>
        <div className="cs-profile-max">
          <div className="card">
            <div className="card-header">
              <div className="card-title">Company Profile</div>
              <div className="card-subtitle">This information appears on payslips and reports</div>
            </div>
            {profileForm && (
              <form onSubmit={handleProfileSubmit}>
                <div className="form-grid-2">
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Company Logo</label>
                    <div className="cs-logo-row">
                      <CompanyLogoPreview logoPath={profileForm.logo} file={logoFile} />
                      <div>
                        <input
                          type="file"
                          accept="image/*"
                          className="form-control"
                          style={{ maxWidth: 280 }}
                          onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                        />
                        <div className="cs-logo-hint">PNG, JPG, SVG · Recommended: 200×60px · Leave blank to keep current</div>
                      </div>
                    </div>
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Company Name <span className="req">*</span></label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={profileForm.name}
                      onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Industry</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Technology, Manufacturing…"
                      value={profileForm.industry}
                      onChange={(e) => setProfileForm({ ...profileForm, industry: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">SECP Registration No.</label>
                    <input
                      type="text"
                      className="form-control"
                      value={profileForm.regNo}
                      onChange={(e) => setProfileForm({ ...profileForm, regNo: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">NTN (National Tax No.)</label>
                    <input
                      type="text"
                      className="form-control"
                      value={profileForm.ntn}
                      onChange={(e) => setProfileForm({ ...profileForm, ntn: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      Tax / Fiscal Year Start Month
                      <span style={{ fontSize: 11, color: 'var(--gray-400)', fontWeight: 400, marginLeft: 4 }}>Pakistan FBR = July</span>
                    </label>
                    <select
                      className="form-select"
                      value={profileForm.taxYearStartMonth}
                      onChange={(e) => setProfileForm({ ...profileForm, taxYearStartMonth: Number(e.target.value) })}
                    >
                      {MONTHS.map((mn, i) => (
                        <option key={mn} value={i + 1}>{mn}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="text"
                      className="form-control"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-control"
                      value={profileForm.email}
                      onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Website</label>
                    <input
                      type="url"
                      className="form-control"
                      placeholder="https://"
                      value={profileForm.website}
                      onChange={(e) => setProfileForm({ ...profileForm, website: e.target.value })}
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Office Address</label>
                    <textarea
                      className="form-control"
                      rows={3}
                      value={profileForm.address}
                      onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                    />
                  </div>
                </div>

                <div className="cs-attendance-section">
                  <div className="cs-attendance-title">
                    <i className="fa-solid fa-calendar-week" style={{ color: 'var(--primary)', marginRight: 6 }} aria-hidden="true" />
                    Weekend Days
                  </div>
                  <div className="cs-attendance-desc">
                    Select which days of the week are weekends. These days are excluded from payroll absent deductions.
                  </div>
                  <div className="cs-weekend-options">
                    {WEEKEND_DAYS.map(({ num, name }) => (
                      <label
                        key={num}
                        className={`cs-weekend-label${profileForm.weekendDays.includes(num) ? ' checked' : ''}`}
                      >
                        <input
                          type="checkbox"
                          checked={profileForm.weekendDays.includes(num)}
                          onChange={() => toggleWeekendDay(num)}
                          style={{ width: 15, height: 15, cursor: 'pointer' }}
                        />
                        {name}
                      </label>
                    ))}
                  </div>
                </div>

                <div className="cs-attendance-section">
                  <div className="cs-attendance-title">
                    <i className="fa-solid fa-clock" style={{ color: 'var(--primary)', marginRight: 6 }} aria-hidden="true" />
                    Attendance — Deductible Break Types
                  </div>
                  <div className="cs-attendance-desc">
                    Select which break types are deducted from employees&apos; net worked hours.
                  </div>
                  <div className="cs-break-options">
                    {BREAK_TYPES.map(({ id, label }) => (
                      <label key={id} className="cs-break-label">
                        <input
                          type="checkbox"
                          checked={profileForm.deductibleBreaks.includes(id)}
                          onChange={() => toggleBreakType(id)}
                          style={{ width: 16, height: 16, cursor: 'pointer' }}
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 16 }}>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    <i className="fa-solid fa-floppy-disk" aria-hidden="true" /> Save Company Profile
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      <div className={`cs-spanel${activeTab === 'users' ? ' active' : ''}`}>
        <div className="section-header mb-2">
          <div style={{ fontSize: 15, fontWeight: 600 }}>{data?.users?.length ?? 0} Users</div>
          <button type="button" className="btn btn-primary" onClick={() => setShowAddUser(true)}>
            <i className="fa-solid fa-user-plus" aria-hidden="true" /> Add User
          </button>
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Basic Salary</th>
                  <th>Leave Quotas</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {(data?.users ?? []).map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="cs-user-cell">
                        <div className="cs-user-avatar">{getInitials(u.name)}</div>
                        <div>
                          <div className="cs-user-name">{u.name}</div>
                          <div className="cs-user-email">{u.email}</div>
                          {u.designation && <div className="cs-user-designation">{u.designation}</div>}
                        </div>
                      </div>
                    </td>
                    <td><RoleBadge role={u.role} /></td>
                    <td>{u.departmentName || '—'}</td>
                    <td className="cs-salary-mono">{u.basicSalary > 0 ? formatMoney(u.basicSalary) : '—'}</td>
                    <td style={{ fontSize: 12.5 }}>
                      <span className="badge badge-blue" title="Annual Leave">{u.annualLeaveQuota} Annual</span>
                      <span className="badge badge-teal" title="Sick Leave" style={{ marginLeft: 3 }}>{u.sickLeaveQuota} Sick</span>
                    </td>
                    <td>
                      <span className={`badge ${u.status === 'active' ? 'badge-green' : 'badge-red'}`}>
                        {u.status ? u.status.charAt(0).toUpperCase() + u.status.slice(1) : '—'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <button type="button" className="btn btn-outline btn-xs" onClick={() => openEditUser(u)}>
                          <i className="fa-solid fa-pen" aria-hidden="true" /> Edit
                        </button>
                        <button
                          type="button"
                          className={`btn btn-xs ${u.status === 'active' ? 'btn-warning' : 'btn-success'}`}
                          onClick={() => handleToggleStatus(u)}
                        >
                          {u.status === 'active' ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!data?.users?.length && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 30, color: 'var(--gray-400)' }}>
                      No users yet. Add your first employee.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className={`cs-spanel${activeTab === 'departments' ? ' active' : ''}`}>
        <div className="section-header mb-2">
          <div style={{ fontSize: 15, fontWeight: 600 }}>{data?.departments?.length ?? 0} Departments</div>
          <button type="button" className="btn btn-primary" onClick={() => setShowAddDept(true)}>
            <i className="fa-solid fa-plus" aria-hidden="true" /> Add Department
          </button>
        </div>
        <div className="cs-dept-grid">
          {(data?.departments ?? []).map((d) => (
            <div key={d.id} className="card cs-dept-card">
              <div className="cs-dept-card-header">
                <div className="cs-dept-icon"><i className="fa-solid fa-layer-group" aria-hidden="true" /></div>
                <button type="button" className="btn btn-danger btn-xs" onClick={() => handleDeleteDept(d)}>
                  <i className="fa-solid fa-trash" aria-hidden="true" />
                </button>
              </div>
              <div className="cs-dept-card-name">{d.name}</div>
              {d.description && <div className="cs-dept-card-desc">{d.description}</div>}
              <div className="cs-dept-card-count">
                <i className="fa-solid fa-users" style={{ color: 'var(--gray-400)', marginRight: 5 }} aria-hidden="true" />
                {d.employeeCount} member{d.employeeCount !== 1 ? 's' : ''}
              </div>
            </div>
          ))}
          {!data?.departments?.length && (
            <div className="card cs-empty-depts">
              <i className="fa-solid fa-sitemap" aria-hidden="true" />
              No departments yet.
            </div>
          )}
        </div>
      </div>

      <SettingsModal
        open={showAddUser}
        title="Add Employee / HR"
        onClose={() => setShowAddUser(false)}
        footer={(
          <>
            <button type="button" className="btn btn-outline" onClick={() => setShowAddUser(false)}>Cancel</button>
            <button type="submit" form="cs-add-user-form" className="btn btn-primary" disabled={saving}>
              <i className="fa-solid fa-user-plus" aria-hidden="true" /> Add User
            </button>
          </>
        )}
      >
        <form id="cs-add-user-form" onSubmit={handleAddUser}>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Full Name <span className="req">*</span></label>
              <input type="text" className="form-control" required value={addUserForm.name} onChange={(e) => setAddUserForm({ ...addUserForm, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Email <span className="req">*</span></label>
              <input type="email" className="form-control" required value={addUserForm.email} onChange={(e) => setAddUserForm({ ...addUserForm, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Password <span className="req">*</span></label>
              <input type="password" className="form-control" required placeholder="Min 6 chars" value={addUserForm.password} onChange={(e) => setAddUserForm({ ...addUserForm, password: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Role <span className="req">*</span></label>
              <select className="form-select" value={addUserForm.role} onChange={(e) => setAddUserForm({ ...addUserForm, role: e.target.value })}>
                {(data?.roles?.length ? data.roles : [{ code: 'employee', name: 'Employee' }]).map((role) => (
                  <option key={role.code} value={role.code}>{role.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Designation</label>
              <input type="text" className="form-control" placeholder="e.g. Software Engineer" value={addUserForm.designation} onChange={(e) => setAddUserForm({ ...addUserForm, designation: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Department</label>
              <select className="form-select" value={addUserForm.departmentId} onChange={(e) => setAddUserForm({ ...addUserForm, departmentId: e.target.value })}>
                <option value="">No Department</option>
                {(data?.departments ?? []).map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input type="text" className="form-control" value={addUserForm.phone} onChange={(e) => setAddUserForm({ ...addUserForm, phone: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">CNIC</label>
              <input type="text" className="form-control" placeholder="XXXXX-XXXXXXX-X" value={addUserForm.cnic} onChange={(e) => setAddUserForm({ ...addUserForm, cnic: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Date of Joining</label>
              <input type="date" className="form-control" value={addUserForm.dateOfJoining} onChange={(e) => setAddUserForm({ ...addUserForm, dateOfJoining: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Annual Leave Quota</label>
              <input type="number" className="form-control" min={0} value={addUserForm.annualLeaveQuota} onChange={(e) => setAddUserForm({ ...addUserForm, annualLeaveQuota: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Sick Leave Quota</label>
              <input type="number" className="form-control" min={0} value={addUserForm.sickLeaveQuota} onChange={(e) => setAddUserForm({ ...addUserForm, sickLeaveQuota: e.target.value })} />
            </div>
          </div>
          <div className="cs-salary-block">
            <div className="cs-salary-block-title">Monthly Salary (PKR)</div>
            <div className="form-grid-3">
              {['basicSalary', 'houseRentAllowance', 'medicalAllowance', 'transportAllowance', 'otherAllowance'].map((field, i) => (
                <div className="form-group" key={field}>
                  <label className="form-label">{['Basic', 'House Rent', 'Medical', 'Transport', 'Other'][i]}</label>
                  <input type="number" className="form-control" min={0} value={addUserForm[field]} onChange={(e) => setAddUserForm({ ...addUserForm, [field]: e.target.value })} />
                </div>
              ))}
            </div>
            <div className="cs-salary-preview">
              <span>Gross: <strong>{formatMoney(addSalaryPreview.gross)}</strong></span>
              <span>Tax/mo: <strong>{formatMoney(addSalaryPreview.taxMon)}</strong></span>
              <span>PF: <strong>{formatMoney(addSalaryPreview.pf)}</strong></span>
              <span>Net: <strong className="cs-salary-preview-net">{formatMoney(addSalaryPreview.net)}</strong></span>
            </div>
          </div>
        </form>
      </SettingsModal>

      <SettingsModal
        open={!!editUser}
        title="Edit User"
        onClose={() => { setEditUser(null); setEditUserForm(null) }}
        footer={(
          <>
            <button type="button" className="btn btn-outline" onClick={() => { setEditUser(null); setEditUserForm(null) }}>Cancel</button>
            <button type="submit" form="cs-edit-user-form" className="btn btn-primary" disabled={saving}>
              <i className="fa-solid fa-floppy-disk" aria-hidden="true" /> Save Changes
            </button>
          </>
        )}
      >
        {editUserForm && (
          <form id="cs-edit-user-form" onSubmit={handleEditUser}>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input type="text" className="form-control" required value={editUserForm.name} onChange={(e) => setEditUserForm({ ...editUserForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-control" required value={editUserForm.email} onChange={(e) => setEditUserForm({ ...editUserForm, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">New Password <span className="text-muted">(blank = keep)</span></label>
                <input type="password" className="form-control" placeholder="Leave blank" value={editUserForm.password} onChange={(e) => setEditUserForm({ ...editUserForm, password: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                {!(data?.roles ?? []).some((role) => role.code === editUserForm.preserveRole) ? (
                  <input type="text" className="form-control" disabled value={getRoleLabel(editUserForm.preserveRole)} />
                ) : (
                  <select className="form-select" value={editUserForm.role} onChange={(e) => setEditUserForm({ ...editUserForm, role: e.target.value })}>
                    {(data?.roles ?? []).map((role) => (
                      <option key={role.code} value={role.code}>{role.name}</option>
                    ))}
                  </select>
                )}
              </div>
              <div className="form-group">
                <label className="form-label">Designation</label>
                <input type="text" className="form-control" value={editUserForm.designation} onChange={(e) => setEditUserForm({ ...editUserForm, designation: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <select className="form-select" value={editUserForm.departmentId} onChange={(e) => setEditUserForm({ ...editUserForm, departmentId: e.target.value })}>
                  <option value="">No Department</option>
                  {(data?.departments ?? []).map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="text" className="form-control" value={editUserForm.phone} onChange={(e) => setEditUserForm({ ...editUserForm, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">CNIC</label>
                <input type="text" className="form-control" value={editUserForm.cnic} onChange={(e) => setEditUserForm({ ...editUserForm, cnic: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Joining</label>
                <input type="date" className="form-control" value={editUserForm.dateOfJoining || ''} onChange={(e) => setEditUserForm({ ...editUserForm, dateOfJoining: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editUserForm.status} onChange={(e) => setEditUserForm({ ...editUserForm, status: e.target.value })}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Annual Leave Quota</label>
                <input type="number" className="form-control" min={0} value={editUserForm.annualLeaveQuota} onChange={(e) => setEditUserForm({ ...editUserForm, annualLeaveQuota: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Sick Leave Quota</label>
                <input type="number" className="form-control" min={0} value={editUserForm.sickLeaveQuota} onChange={(e) => setEditUserForm({ ...editUserForm, sickLeaveQuota: e.target.value })} />
              </div>
            </div>
            <div className="cs-salary-block">
              <div className="cs-salary-block-title">Monthly Salary</div>
              <div className="form-grid-3">
                {['basicSalary', 'houseRentAllowance', 'medicalAllowance', 'transportAllowance', 'otherAllowance'].map((field, i) => (
                  <div className="form-group" key={field}>
                    <label className="form-label">{['Basic', 'House Rent', 'Medical', 'Transport', 'Other'][i]}</label>
                    <input type="number" className="form-control" min={0} value={editUserForm[field]} onChange={(e) => setEditUserForm({ ...editUserForm, [field]: e.target.value })} />
                  </div>
                ))}
              </div>
            </div>
          </form>
        )}
      </SettingsModal>

      <SettingsModal
        open={showAddDept}
        title="Add Department"
        onClose={() => setShowAddDept(false)}
        small
        footer={(
          <>
            <button type="button" className="btn btn-outline" onClick={() => setShowAddDept(false)}>Cancel</button>
            <button type="submit" form="cs-add-dept-form" className="btn btn-primary" disabled={saving}>Create Department</button>
          </>
        )}
      >
        <form id="cs-add-dept-form" onSubmit={handleAddDept}>
          <div className="form-group">
            <label className="form-label">Department Name <span className="req">*</span></label>
            <input type="text" className="form-control" required placeholder="e.g. Engineering" value={addDeptName} onChange={(e) => setAddDeptName(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-control" rows={2} placeholder="Brief description…" value={addDeptDesc} onChange={(e) => setAddDeptDesc(e.target.value)} />
          </div>
        </form>
      </SettingsModal>
    </div>
  )
}
