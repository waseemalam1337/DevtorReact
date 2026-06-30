import { useCallback, useEffect, useState } from 'react'
import Toast from '../components/Toast'
import { getUploadUrl } from '../config/api'
import { changePassword, fetchProfilePage, updateProfile } from '../services/profileApi'
import { getCompanyAbbrev } from '../utils/formatters'
import { formatMoney } from '../utils/formatters'
import '../styles/profile-page.css'
import '../styles/company-settings-page.css'
import '../styles/fbr-payments-page.css'

const ROLE_BADGES = {
  superadmin: { className: 'badge-red', label: 'Super Admin' },
  companyadmin: { className: 'badge-blue', label: 'Company Admin' },
  hr: { className: 'badge-teal', label: 'HR Manager' },
  finance: { className: 'badge-blue', label: 'Finance' },
  employee: { className: 'badge-gray', label: 'Employee' },
}

const TABS = [
  { id: 'info', label: 'My Info', icon: 'fa-id-card' },
  { id: 'bank', label: 'Bank Details', icon: 'fa-building-columns' },
  { id: 'security', label: 'Security', icon: 'fa-lock' },
  { id: 'edit', label: 'Edit Profile', icon: 'fa-pen', requiresEdit: true },
  { id: 'history', label: 'History', icon: 'fa-clock-rotate-left' },
]

function InfoRow({ label, value, mono = false }) {
  return (
    <div className="info-row">
      <span className="ilab">{label}</span>
      <span className="ival" style={mono ? { fontFamily: 'var(--mono)' } : undefined}>{value || '—'}</span>
    </div>
  )
}

function LeaveBalanceBar({ label, quota, used, remaining }) {
  const pct = quota > 0 ? Math.round((used / quota) * 100) : 0
  const color = pct > 80 ? 'var(--danger)' : pct > 50 ? 'var(--warning)' : 'var(--success)'

  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}>
        <span style={{ fontWeight: 500 }}>{label}</span>
        <span className="text-muted">{remaining} of {quota} remaining</span>
      </div>
      <div className="leave-bar">
        <div className="leave-bar-fill" style={{ width: `${Math.min(pct, 100)}%`, background: color }} />
      </div>
    </div>
  )
}

function AuditBadge({ action }) {
  const cls = action === 'create' ? 'badge-green' : action === 'delete' ? 'badge-red' : 'badge-amber'
  return <span className={`badge ${cls}`}>{action.charAt(0).toUpperCase() + action.slice(1)}</span>
}

export default function ProfilePage({ user: sessionUser, onUserRefresh }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState('info')
  const [editForm, setEditForm] = useState(null)
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchProfilePage()
      setData(result)
      setEditForm({
        name: result.user.name,
        phone: result.user.phone || '',
        cnic: result.user.cnic || '',
        address: result.user.address || '',
        dateOfBirth: result.user.dateOfBirthRaw || '',
      })
      if (!result.canEditProfile) {
        setActiveTab('security')
      }
    } catch (err) {
      setError(err.message || 'Failed to load profile.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  function showToast(message, type = 'success') {
    setToast({ message, type })
  }

  async function handleProfileUpdate(e) {
    e.preventDefault()
    if (!editForm) return
    setSaving(true)
    try {
      const result = await updateProfile({
        name: editForm.name,
        phone: editForm.phone || null,
        cnic: editForm.cnic || null,
        address: editForm.address || null,
        dateOfBirth: editForm.dateOfBirth || null,
      })
      showToast(result.message)
      await load()
      if (onUserRefresh) await onUserRefresh()
    } catch (err) {
      showToast(err.message || 'Failed to update profile.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handlePasswordChange(e) {
    e.preventDefault()
    setSaving(true)
    try {
      const result = await changePassword(passwordForm)
      showToast(result.message)
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch (err) {
      showToast(err.message || 'Failed to change password.', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (loading && !data) {
    return <div className="card" style={{ padding: 24 }}>Loading profile...</div>
  }

  if (error && !data) {
    return <div className="card" style={{ padding: 24 }}><p>{error}</p></div>
  }

  const profile = data?.user ?? {}
  const stats = data?.stats ?? {}
  const leave = data?.leaveBalance ?? {}
  const roleBadge = ROLE_BADGES[profile.role] ?? { className: 'badge-gray', label: profile.role }
  const logoUrl = profile.companyLogo ? getUploadUrl(profile.companyLogo) : null
  const hasBank = profile.bankName || profile.bankAccountNo
  const visibleTabs = TABS.filter((tab) => !tab.requiresEdit || data?.canEditProfile)
  const currentYear = new Date().getFullYear()

  return (
    <div className="profile-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="card mb-3 profile-header-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
          <div className="avatar-wrap">
            <div className="avatar-circle">{getCompanyAbbrev(profile.name)}</div>
            {logoUrl && (
              <img src={logoUrl} alt="" className="company-logo-badge" title={profile.companyName || ''} />
            )}
          </div>

          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 21, fontWeight: 700 }}>{profile.name}</div>
            <div style={{ color: 'var(--gray-500)', fontSize: 13.5, marginTop: 2 }}>{profile.designation || '—'}</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8, alignItems: 'center' }}>
              <span className={`badge ${roleBadge.className}`}>{roleBadge.label}</span>
              {profile.departmentName && <span className="badge badge-blue">{profile.departmentName}</span>}
              {profile.companyName && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--gray-500)' }}>
                  {logoUrl ? (
                    <img src={logoUrl} alt="" style={{ width: 14, height: 14, borderRadius: '50%', objectFit: 'cover' }} />
                  ) : (
                    <i className="fa-solid fa-building" style={{ fontSize: 11 }} />
                  )}
                  {profile.companyName}
                  {profile.companyIndustry ? ` · ${profile.companyIndustry}` : ''}
                </span>
              )}
            </div>
          </div>

          <div className="mini-stats">
            <div>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--success)' }}>{stats.daysPresentThisMonth ?? 0}</div>
              <div style={{ fontSize: 11, color: 'var(--gray-500)' }}>Days Present</div>
            </div>
            <div>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--warning)' }}>{stats.pendingLeaves ?? 0}</div>
              <div style={{ fontSize: 11, color: 'var(--gray-500)' }}>Pending Leaves</div>
            </div>
            <div>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--danger)' }}>{stats.openDisputes ?? 0}</div>
              <div style={{ fontSize: 11, color: 'var(--gray-500)' }}>Open Disputes</div>
            </div>
          </div>
        </div>
      </div>

      <div className="profile-tabs">
        {visibleTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`ptab${activeTab === tab.id ? ' active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <i className={`fa-solid ${tab.icon}`} /> {tab.label}
          </button>
        ))}
      </div>

      <div className={`ppanel${activeTab === 'info' ? ' active' : ''}`}>
        <div className="grid-2">
          <div className="card">
            <div className="card-title" style={{ marginBottom: 14 }}>Personal Information</div>
            <InfoRow label="Full Name" value={profile.name} />
            <InfoRow label="Email" value={profile.email} />
            <InfoRow label="Phone" value={profile.phone} />
            <InfoRow label="CNIC" value={profile.cnic} />
            <InfoRow label="Date of Birth" value={profile.dateOfBirth} />
            <InfoRow label="Address" value={profile.address} />
          </div>
          <div>
            <div className="card mb-2">
              <div className="card-title" style={{ marginBottom: 14 }}>Employment Details</div>
              <InfoRow label="Designation" value={profile.designation} />
              <InfoRow label="Department" value={profile.departmentName} />
              <InfoRow label="Reports To" value={profile.reportsToName} />
              <InfoRow label="Company" value={profile.companyName || 'System'} />
              <InfoRow label="Date of Joining" value={profile.dateOfJoining} />
              <InfoRow label="Basic Salary" value={profile.basicSalary != null ? formatMoney(profile.basicSalary) : '—'} />
              <InfoRow label="Gross Salary" value={profile.grossSalary != null ? formatMoney(profile.grossSalary) : '—'} />
            </div>
            <div className="card">
              <div className="card-title" style={{ marginBottom: 14 }}>Leave Balance {currentYear}</div>
              <LeaveBalanceBar label="Annual Leave" quota={leave.annualQuota} used={leave.annualUsed} remaining={leave.annualRemaining} />
              <LeaveBalanceBar label="Sick Leave" quota={leave.sickQuota} used={leave.sickUsed} remaining={leave.sickRemaining} />
            </div>
          </div>
        </div>
      </div>

      <div className={`ppanel${activeTab === 'bank' ? ' active' : ''}`}>
        <div className="card" style={{ maxWidth: 540 }}>
          <div className="card-title" style={{ marginBottom: 14 }}>Bank Account Details</div>
          {hasBank ? (
            <>
              <InfoRow label="Bank Name" value={profile.bankName} />
              <InfoRow label="Account Number" value={profile.bankAccountNo} mono />
              <InfoRow label="IBAN" value={profile.bankIban} mono />
              <InfoRow label="Branch" value={profile.bankBranch} />
              <div style={{ marginTop: 16, padding: '10px 14px', background: 'var(--gray-50)', borderRadius: 'var(--radius)', fontSize: 12, color: 'var(--gray-500)' }}>
                <i className="fa-solid fa-shield-halved" style={{ marginRight: 5 }} />
                Bank details are confidential and only visible to you and HR/Admin.
              </div>
            </>
          ) : (
            <div style={{ textAlign: 'center', padding: 32, color: 'var(--gray-400)' }}>
              <i className="fa-solid fa-building-columns" style={{ fontSize: 36, display: 'block', marginBottom: 12 }} />
              No bank details on file. Please contact HR to add your bank information.
            </div>
          )}
        </div>
      </div>

      <div className={`ppanel${activeTab === 'security' ? ' active' : ''}`}>
        <div className="card" style={{ maxWidth: 480 }}>
          <div className="card-header">
            <div className="card-title">Change Password</div>
          </div>
          {!data?.canEditProfile && (
            <div style={{ padding: '10px 14px', background: 'var(--primary-light)', borderRadius: 'var(--radius)', fontSize: 13, color: 'var(--primary)', marginBottom: 16 }}>
              <i className="fa-solid fa-circle-info" style={{ marginRight: 6 }} />
              As an employee, you can only update your password. Contact HR for any other profile changes.
            </div>
          )}
          <form onSubmit={handlePasswordChange}>
            <div className="form-group">
              <label className="form-label">Current Password <span className="req">*</span></label>
              <input type="password" className="form-control" required value={passwordForm.currentPassword} onChange={(e) => setPasswordForm((p) => ({ ...p, currentPassword: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">New Password <span className="req">*</span></label>
              <input type="password" className="form-control" required placeholder="Minimum 6 characters" value={passwordForm.newPassword} onChange={(e) => setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm New Password <span className="req">*</span></label>
              <input type="password" className="form-control" required value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <i className="fa-solid fa-lock" /> Update Password
            </button>
          </form>
        </div>
      </div>

      {data?.canEditProfile && editForm && (
        <div className={`ppanel${activeTab === 'edit' ? ' active' : ''}`}>
          <div className="card" style={{ maxWidth: 600 }}>
            <div className="card-header">
              <div className="card-title">Edit Profile</div>
            </div>
            <form onSubmit={handleProfileUpdate}>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Full Name <span className="req">*</span></label>
                  <input type="text" className="form-control" required value={editForm.name} onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input type="text" className="form-control" value={editForm.phone} onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">CNIC</label>
                  <input type="text" className="form-control" value={editForm.cnic} onChange={(e) => setEditForm((p) => ({ ...p, cnic: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth</label>
                  <input type="date" className="form-control" value={editForm.dateOfBirth} onChange={(e) => setEditForm((p) => ({ ...p, dateOfBirth: e.target.value }))} />
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Address</label>
                  <textarea className="form-control" rows={2} value={editForm.address} onChange={(e) => setEditForm((p) => ({ ...p, address: e.target.value }))} />
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  <i className="fa-solid fa-floppy-disk" /> Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className={`ppanel${activeTab === 'history' ? ' active' : ''}`}>
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Profile Change History</div>
              <div className="card-subtitle">Audit trail of all changes to this profile</div>
            </div>
          </div>
          {(data?.auditHistory ?? []).length > 0 ? (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date & Time</th>
                    <th>Action</th>
                    <th>Field</th>
                    <th>Old Value</th>
                    <th>New Value</th>
                    <th>Changed By</th>
                  </tr>
                </thead>
                <tbody>
                  {data.auditHistory.map((row) => (
                    <tr key={row.id}>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 12.5 }}>{row.createdAt}</td>
                      <td><AuditBadge action={row.action} /></td>
                      <td style={{ fontFamily: 'var(--mono)', fontSize: 12 }}>{row.fieldName || '—'}</td>
                      <td style={{ color: 'var(--danger)', fontSize: 12.5, maxWidth: 160, wordBreak: 'break-all' }}>{row.oldValue || '—'}</td>
                      <td style={{ color: 'var(--success)', fontSize: 12.5, maxWidth: 160, wordBreak: 'break-all' }}>{row.newValue || '—'}</td>
                      <td style={{ fontSize: 12.5 }}>{row.changedByName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: 32, color: 'var(--gray-400)' }}>
              <i className="fa-solid fa-clock-rotate-left" style={{ fontSize: 36, display: 'block', marginBottom: 12 }} />
              No history recorded yet.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
