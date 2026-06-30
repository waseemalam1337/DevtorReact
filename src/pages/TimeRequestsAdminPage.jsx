import { useCallback, useEffect, useState } from 'react'
import Toast from '../components/Toast'
import {
  approveTimeRequest,
  fetchTimeRequestsAdmin,
  rejectTimeRequest,
} from '../services/timeRequestsAdminApi'
import { getInitials } from '../utils/roles'
import { canViewPage } from '../utils/permissions'
import '../styles/time-requests-admin-page.css'
import '../styles/dashboard.css'
import '../styles/company-settings-page.css'

const STATUS_TABS = [
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
  { id: '', label: 'All' },
]

const ENTRY_BADGE = {
  work: 'entry-work',
  lunch: 'entry-lunch',
  short: 'entry-short',
  prayer: 'entry-prayer',
  other: 'entry-other',
}

const STATUS_BADGE = {
  pending: 'badge-amber',
  approved: 'badge-green',
  rejected: 'badge-red',
}

function getStatusFromQuery() {
  const status = new URLSearchParams(window.location.search).get('status')
  return STATUS_TABS.some((tab) => tab.id === status) ? status : 'pending'
}

function syncStatusQuery(status) {
  const url = new URL(window.location.href)
  if (status) url.searchParams.set('status', status)
  else url.searchParams.delete('status')
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}`)
}

function formatDisplayDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function formatWeekday(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-GB', { weekday: 'short' })
}

function formatTime(value) {
  if (!value) return '?'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '?'
  return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false })
}

function formatReviewedAt(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

function formatDuration(minutes) {
  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return `${hours}h ${mins}m`
  }
  return `${minutes}m`
}

function formatHours(hours) {
  if (!hours || hours <= 0) return null
  const wholeHours = Math.floor(hours)
  const mins = Math.round((hours - wholeHours) * 60)
  if (wholeHours > 0 && mins > 0) return `${wholeHours}h ${mins}m`
  if (wholeHours > 0) return `${wholeHours}h`
  return `${mins}m`
}

function ReviewModal({ open, variant, title, onClose, children, footer }) {
  if (!open) return null

  return (
    <div className="tr-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="tr-modal" onClick={(e) => e.stopPropagation()}>
        <div className={`tr-modal-header ${variant}`}>
          <div className="tr-modal-header-row">
            <div className="tr-modal-title">{title}</div>
            <button type="button" className="tr-modal-close" onClick={onClose} aria-label="Close">&times;</button>
          </div>
        </div>
        <div className="tr-modal-body">{children}</div>
        {footer && <div className="tr-modal-footer">{footer}</div>}
      </div>
    </div>
  )
}

export default function TimeRequestsAdminPage({ user }) {
  const canAccess = canViewPage(user, 'time_requests_admin')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [statusFilter, setStatusFilter] = useState(getStatusFromQuery)
  const [saving, setSaving] = useState(false)
  const [approveTarget, setApproveTarget] = useState(null)
  const [rejectTarget, setRejectTarget] = useState(null)
  const [approveNote, setApproveNote] = useState('')
  const [rejectNote, setRejectNote] = useState('')

  const loadRequests = useCallback(async (status) => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchTimeRequestsAdmin({ status: status || undefined })
      setData(result)
    } catch (err) {
      setError(err.message || 'Failed to load time requests.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!canAccess) return
    const status = getStatusFromQuery()
    setStatusFilter(status)
    loadRequests(status)
  }, [canAccess, loadRequests])

  function showToast(message, type = 'success') {
    setToast({ message, type })
  }

  function handleStatusChange(status) {
    setStatusFilter(status)
    syncStatusQuery(status)
    loadRequests(status)
  }

  function openApprove(item) {
    setApproveTarget(item)
    setApproveNote('')
  }

  function openReject(item) {
    setRejectTarget(item)
    setRejectNote('')
  }

  async function handleApprove(event) {
    event.preventDefault()
    if (!approveTarget) return

    setSaving(true)
    try {
      const result = await approveTimeRequest(approveTarget.id, approveNote.trim())
      showToast(result.message)
      setApproveTarget(null)
      await loadRequests(statusFilter)
    } catch (err) {
      showToast(err.message || 'Failed to approve request.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleReject(event) {
    event.preventDefault()
    if (!rejectTarget || !rejectNote.trim()) return

    setSaving(true)
    try {
      const result = await rejectTimeRequest(rejectTarget.id, rejectNote.trim())
      showToast(result.message, 'warning')
      setRejectTarget(null)
      await loadRequests(statusFilter)
    } catch (err) {
      showToast(err.message || 'Failed to reject request.', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (!canAccess) {
    return (
      <div className="card" style={{ padding: 24 }}>
        <p>You do not have permission to view time requests.</p>
      </div>
    )
  }

  if (loading && !data) {
    return <div className="card" style={{ padding: 24 }}>Loading time requests...</div>
  }

  if (error && !data) {
    return <div className="card" style={{ padding: 24 }}><p>{error}</p></div>
  }

  const items = data?.items ?? []
  const pendingCount = data?.pendingCount ?? 0
  const canApprove = data?.canApprove ?? false

  return (
    <div className="time-requests-admin-page company-settings-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="section-header">
        <div>
          <h2>Missing Time Requests</h2>
          <p className="text-muted text-sm mt-1">Review and approve employee missing punch requests</p>
        </div>
        {pendingCount > 0 && (
          <span className="badge badge-amber" style={{ fontSize: 13, padding: '6px 12px' }}>
            <i className="fa-solid fa-clock" style={{ marginRight: 5 }} />
            {pendingCount} pending
          </span>
        )}
      </div>

      <div className="status-tabs">
        {STATUS_TABS.map((tab) => {
          const active = statusFilter === tab.id
          return (
            <button
              key={tab.id || 'all'}
              type="button"
              className={`btn btn-sm ${active ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => handleStatusChange(tab.id)}
            >
              {tab.label}
              {tab.id === 'pending' && pendingCount > 0 && (
                <span className="status-tab-count">{pendingCount}</span>
              )}
            </button>
          )
        })}
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Date</th>
                <th>Type</th>
                <th>Time</th>
                <th>Duration</th>
                <th>Reason</th>
                <th>Current Attendance</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="employee-cell">
                      <div className="employee-avatar">{getInitials(item.employeeName)}</div>
                      <div>
                        <div className="employee-name">{item.employeeName}</div>
                        <div className="employee-designation">{item.designation || ''}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <strong>{formatDisplayDate(item.requestDate)}</strong>
                    <br />
                    <span className="text-muted text-sm">{formatWeekday(item.requestDate)}</span>
                  </td>
                  <td>
                    <span className={`badge ${ENTRY_BADGE[item.entryType] ?? 'entry-other'}`}>
                      {item.entryTypeLabel}
                    </span>
                  </td>
                  <td className="time-mono">
                    {formatTime(item.punchIn)}
                    <br />
                    <span className="time-sub">→ {formatTime(item.punchOut)}</span>
                  </td>
                  <td>
                    <span className="badge badge-blue">{formatDuration(item.durationMinutes)}</span>
                  </td>
                  <td className="reason-cell">{item.reason}</td>
                  <td className="attendance-cell">
                    {item.attendanceId ? (
                      <>
                        <div>
                          {formatTime(item.attendanceClockIn)} → {formatTime(item.attendanceClockOut)}
                        </div>
                        {item.attendanceTotalHours > 0 && (
                          <div className="attendance-hours">{formatHours(item.attendanceTotalHours)}</div>
                        )}
                      </>
                    ) : (
                      <span className="text-muted">No record</span>
                    )}
                  </td>
                  <td>
                    <span className={`badge ${STATUS_BADGE[item.status] ?? 'badge-gray'}`}>
                      {item.status ? item.status.charAt(0).toUpperCase() + item.status.slice(1) : '—'}
                    </span>
                    {item.reviewedByName && (
                      <div className="review-meta">by {item.reviewedByName}</div>
                    )}
                    {item.reviewNote && (
                      <div className="review-note">{item.reviewNote}</div>
                    )}
                  </td>
                  <td>
                    {item.status === 'pending' && canApprove ? (
                      <div className="action-stack">
                        <button type="button" className="btn btn-success btn-xs" onClick={() => openApprove(item)}>
                          <i className="fa-solid fa-check" /> Approve
                        </button>
                        <button type="button" className="btn btn-danger btn-xs" onClick={() => openReject(item)}>
                          <i className="fa-solid fa-xmark" /> Reject
                        </button>
                      </div>
                    ) : item.status === 'pending' ? (
                      <span className="text-muted text-sm">View only</span>
                    ) : (
                      <span className="text-muted text-sm">{formatReviewedAt(item.reviewedAt)}</span>
                    )}
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={9} className="empty-row">
                    <i className="fa-solid fa-inbox" />
                    No {statusFilter || ''} requests found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ReviewModal
        open={!!approveTarget}
        variant="success"
        title={<><i className="fa-solid fa-check-circle" style={{ marginRight: 8 }} />Approve Request</>}
        onClose={() => setApproveTarget(null)}
        footer={(
          <>
            <button type="button" className="btn btn-outline" onClick={() => setApproveTarget(null)}>Cancel</button>
            <button type="submit" form="approve-time-request-form" className="btn btn-success" disabled={saving}>
              <i className="fa-solid fa-check" /> {saving ? 'Saving...' : 'Confirm Approval'}
            </button>
          </>
        )}
      >
        {approveTarget && (
          <form id="approve-time-request-form" onSubmit={handleApprove}>
            <div className="approve-summary">
              <i className="fa-solid fa-user" style={{ marginRight: 6 }} />
              <strong>{approveTarget.employeeName}</strong>
              {' · '}
              {formatDisplayDate(approveTarget.requestDate)}
              {' · '}
              {formatTime(approveTarget.punchIn)}–{formatTime(approveTarget.punchOut)}
            </div>
            <div className="approve-type-info">
              <i className={`fa-solid fa-${approveTarget.entryType === 'work' ? 'clock' : 'mug-hot'}`} style={{ marginRight: 5, color: 'var(--primary)' }} />
              Type: <strong>{approveTarget.entryTypeLabel}</strong>
              {' — '}
              {approveTarget.entryType === 'work'
                ? <>Will be <strong>added to worked hours</strong>.</>
                : <>Will be recorded as a <strong>break (deducted)</strong>.</>}
            </div>
            <div className="form-group">
              <label className="form-label">Review Note <span className="text-muted">(optional)</span></label>
              <textarea
                className="form-control"
                rows={2}
                value={approveNote}
                onChange={(e) => setApproveNote(e.target.value)}
                placeholder="e.g. Verified with supervisor, approved."
              />
            </div>
            <div className="approve-info-box">
              <i className="fa-solid fa-circle-info" style={{ marginRight: 5 }} />
              Approving will add this time to the employee&apos;s attendance and recalculate their working hours automatically.
            </div>
          </form>
        )}
      </ReviewModal>

      <ReviewModal
        open={!!rejectTarget}
        variant="danger"
        title={<><i className="fa-solid fa-xmark-circle" style={{ marginRight: 8 }} />Reject Request</>}
        onClose={() => setRejectTarget(null)}
        footer={(
          <>
            <button type="button" className="btn btn-outline" onClick={() => setRejectTarget(null)}>Cancel</button>
            <button type="submit" form="reject-time-request-form" className="btn btn-danger" disabled={saving || !rejectNote.trim()}>
              <i className="fa-solid fa-xmark" /> Reject Request
            </button>
          </>
        )}
      >
        {rejectTarget && (
          <form id="reject-time-request-form" onSubmit={handleReject}>
            <div style={{ fontSize: 13.5, color: 'var(--gray-700)', marginBottom: 14 }}>
              Rejecting request from <strong>{rejectTarget.employeeName}</strong>. The employee will be notified.
            </div>
            <div className="form-group">
              <label className="form-label">Rejection Reason <span className="req">*</span></label>
              <textarea
                className="form-control"
                rows={3}
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                required
                placeholder="Explain why this request is being rejected…"
              />
            </div>
          </form>
        )}
      </ReviewModal>
    </div>
  )
}
