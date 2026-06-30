import { useCallback, useEffect, useMemo, useState } from 'react'
import Toast from '../components/Toast'
import {
  applyLeave,
  cancelLeave,
  fetchMyLeaves,
} from '../services/myLeavesApi'
import '../styles/time-requests-admin-page.css'
import '../styles/dashboard.css'
import '../styles/company-settings-page.css'

const LEAVE_TYPES = [
  { value: 'annual', label: 'Annual Leave' },
  { value: 'sick', label: 'Sick Leave' },
  { value: 'casual', label: 'Casual Leave' },
  { value: 'maternity', label: 'Maternity Leave' },
  { value: 'paternity', label: 'Paternity Leave' },
  { value: 'unpaid', label: 'Unpaid Leave' },
]

const STATUS_BADGE = {
  pending: 'badge-amber',
  approved: 'badge-green',
  rejected: 'badge-red',
}

function getMinDate() {
  const d = new Date()
  d.setDate(d.getDate() - 7)
  return d.toISOString().slice(0, 10)
}

const EMPTY_FORM = {
  leaveType: 'annual',
  fromDate: '',
  toDate: '',
  reason: '',
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function countWorkingDays(fromDate, toDate) {
  if (!fromDate || !toDate) return 0
  const start = new Date(`${fromDate}T00:00:00`)
  const end = new Date(`${toDate}T00:00:00`)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return 0

  let days = 0
  const cur = new Date(start)
  while (cur <= end) {
    const dow = cur.getDay()
    if (dow >= 1 && dow <= 5) days += 1
    cur.setDate(cur.getDate() + 1)
  }
  return days
}

function Modal({ open, onClose, title, children, footer }) {
  if (!open) return null
  return (
    <div className="tr-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="tr-modal" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
        <div className="tr-modal-header" style={{ background: 'var(--primary)', color: '#fff' }}>
          <div className="tr-modal-header-row">
            <div className="tr-modal-title">{title}</div>
            <button type="button" className="tr-modal-close" onClick={onClose} aria-label="Close">&times;</button>
          </div>
        </div>
        {children}
        {footer}
      </div>
    </div>
  )
}

function StatCard({ icon, iconClass, label, value }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${iconClass}`}>
        <i className={`fa-solid ${icon}`} aria-hidden="true" />
      </div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
    </div>
  )
}

export default function MyLeavesPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [saving, setSaving] = useState(false)
  const [showApply, setShowApply] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)

  const minDate = useMemo(() => getMinDate(), [])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchMyLeaves()
      setData(result)
    } catch (err) {
      setError(err.message || 'Failed to load leave requests.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const workingDaysPreview = useMemo(
    () => countWorkingDays(form.fromDate, form.toDate),
    [form.fromDate, form.toDate],
  )

  function showToast(message, type = 'success') {
    setToast({ message, type })
  }

  async function handleApply(e) {
    e.preventDefault()
    setSaving(true)
    try {
      const result = await applyLeave({
        leaveType: form.leaveType,
        fromDate: form.fromDate,
        toDate: form.toDate,
        reason: form.reason,
      })
      showToast(result.message)
      setShowApply(false)
      setForm(EMPTY_FORM)
      await load()
    } catch (err) {
      showToast(err.message || 'Failed to submit leave request.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleCancel(id) {
    if (!window.confirm('Cancel this leave request?')) return
    try {
      const result = await cancelLeave(id)
      showToast(result.message, 'warning')
      await load()
    } catch (err) {
      showToast(err.message || 'Failed to cancel leave request.', 'error')
    }
  }

  if (loading && !data) {
    return <div className="card" style={{ padding: 24 }}>Loading leave requests...</div>
  }

  if (error && !data) {
    return <div className="card" style={{ padding: 24 }}><p>{error}</p></div>
  }

  const balance = data?.balance ?? {}
  const items = data?.items ?? []

  return (
    <div className="time-requests-admin-page company-settings-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 20 }}>
        <StatCard icon="fa-umbrella-beach" iconClass="blue" label="Annual Quota" value={balance.annualQuota ?? 0} />
        <StatCard icon="fa-check-circle" iconClass="green" label="Annual Used" value={balance.annualUsed ?? 0} />
        <StatCard icon="fa-hospital" iconClass="teal" label="Sick Quota" value={balance.sickQuota ?? 0} />
        <StatCard icon="fa-stethoscope" iconClass="amber" label="Sick Used" value={balance.sickUsed ?? 0} />
      </div>

      <div className="section-header mb-3">
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 600 }}>My Leave Requests</h2>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowApply(true)}>
          <i className="fa-solid fa-plus" /> Apply for Leave
        </button>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Type</th>
                <th>From</th>
                <th>To</th>
                <th>Days</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Approved By</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr key={row.id}>
                  <td><span className="badge badge-blue">{row.leaveTypeLabel || row.leaveType}</span></td>
                  <td>{formatDate(row.fromDate)}</td>
                  <td>{formatDate(row.toDate)}</td>
                  <td>{row.totalDays}</td>
                  <td style={{ maxWidth: 200 }}>{row.reason}</td>
                  <td>
                    <span className={`badge ${STATUS_BADGE[row.status] ?? 'badge-gray'}`}>
                      {row.status.charAt(0).toUpperCase() + row.status.slice(1)}
                    </span>
                    {row.rejectionReason && (
                      <div className="text-muted text-sm" style={{ marginTop: 4 }}>{row.rejectionReason}</div>
                    )}
                  </td>
                  <td>{row.approvedByName || '—'}</td>
                  <td>
                    {row.canCancel && (
                      <button type="button" className="btn btn-danger btn-xs" onClick={() => handleCancel(row.id)}>
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 30, color: 'var(--gray-400)' }}>
                    No leave requests yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={showApply}
        onClose={() => setShowApply(false)}
        title="Apply for Leave"
        footer={(
          <div className="tr-modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setShowApply(false)}>Cancel</button>
            <button type="submit" form="apply-leave-form" className="btn btn-primary" disabled={saving}>
              <i className="fa-solid fa-paper-plane" /> Submit Request
            </button>
          </div>
        )}
      >
        <form id="apply-leave-form" onSubmit={handleApply}>
          <div className="tr-modal-body">
            <div className="form-group">
              <label className="form-label">Leave Type</label>
              <select
                className="form-select"
                value={form.leaveType}
                onChange={(e) => setForm((p) => ({ ...p, leaveType: e.target.value }))}
              >
                {LEAVE_TYPES.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">From Date <span className="req">*</span></label>
                <input
                  type="date"
                  className="form-control"
                  required
                  min={minDate}
                  value={form.fromDate}
                  onChange={(e) => setForm((p) => ({ ...p, fromDate: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">To Date <span className="req">*</span></label>
                <input
                  type="date"
                  className="form-control"
                  required
                  min={minDate}
                  value={form.toDate}
                  onChange={(e) => setForm((p) => ({ ...p, toDate: e.target.value }))}
                />
              </div>
            </div>

            {workingDaysPreview > 0 && (
              <div style={{ background: 'var(--gray-50)', borderRadius: 'var(--radius)', padding: '10px 12px', fontSize: 12.5, color: 'var(--gray-600)', marginBottom: 12 }}>
                <i className="fa-solid fa-calendar-day" style={{ marginRight: 5, color: 'var(--primary)' }} />
                Working days: <strong>{workingDaysPreview}</strong> (weekends excluded)
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Reason <span className="req">*</span></label>
              <textarea
                className="form-control"
                rows={3}
                required
                placeholder="Briefly describe the reason for your leave…"
                value={form.reason}
                onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
              />
            </div>

            <p className="form-hint" style={{ fontSize: 12.5, color: 'var(--gray-500)', margin: 0 }}>
              <i className="fa-solid fa-circle-info" style={{ marginRight: 6 }} />
              Weekends are excluded from the leave count. Your manager will be notified.
            </p>
          </div>
        </form>
      </Modal>
    </div>
  )
}
