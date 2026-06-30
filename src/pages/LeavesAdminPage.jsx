import { useCallback, useEffect, useState } from 'react'
import Toast from '../components/Toast'
import {
  approveLeave,
  fetchLeavesAdmin,
  rejectLeave,
} from '../services/leavesAdminApi'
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

function formatShortDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
}

function formatFullDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function formatDateRange(from, to) {
  return `${formatShortDate(from)} – ${formatFullDate(to)}`
}

function RejectModal({ open, target, rejectNote, setRejectNote, saving, onClose, onSubmit }) {
  if (!open || !target) return null

  return (
    <div className="tr-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="tr-modal" onClick={(e) => e.stopPropagation()}>
        <div className="tr-modal-header danger">
          <div className="tr-modal-header-row">
            <div className="tr-modal-title">Reject Leave Request</div>
            <button type="button" className="tr-modal-close" onClick={onClose} aria-label="Close">&times;</button>
          </div>
        </div>
        <form onSubmit={onSubmit}>
          <div className="tr-modal-body">
            <div style={{ fontSize: 13.5, color: 'var(--gray-700)', marginBottom: 14 }}>
              Rejecting leave for <strong>{target.employeeName}</strong>
              {' '}({formatDateRange(target.fromDate, target.toDate)})
            </div>
            <div className="form-group">
              <label className="form-label">Rejection Reason <span className="req">*</span></label>
              <textarea
                className="form-control"
                rows={3}
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                required
                placeholder="Provide a reason for rejection…"
              />
            </div>
          </div>
          <div className="tr-modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-danger" disabled={saving || !rejectNote.trim()}>
              <i className="fa-solid fa-xmark" /> Reject
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function LeavesAdminPage({ user }) {
  const canAccess = canViewPage(user, 'leaves_admin')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [statusFilter, setStatusFilter] = useState(getStatusFromQuery)
  const [saving, setSaving] = useState(false)
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectNote, setRejectNote] = useState('')

  const loadLeaves = useCallback(async (status) => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchLeavesAdmin({ status: status || undefined })
      setData(result)
    } catch (err) {
      setError(err.message || 'Failed to load leave requests.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!canAccess) return
    const status = getStatusFromQuery()
    setStatusFilter(status)
    loadLeaves(status)
  }, [canAccess, loadLeaves])

  function showToast(message, type = 'success') {
    setToast({ message, type })
  }

  function handleStatusChange(status) {
    setStatusFilter(status)
    syncStatusQuery(status)
    loadLeaves(status)
  }

  async function handleApprove(item) {
    if (!window.confirm('Approve this leave?')) return

    setSaving(true)
    try {
      const result = await approveLeave(item.id)
      showToast(result.message)
      await loadLeaves(statusFilter)
    } catch (err) {
      showToast(err.message || 'Failed to approve leave.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleReject(event) {
    event.preventDefault()
    if (!rejectTarget || !rejectNote.trim()) return

    setSaving(true)
    try {
      const result = await rejectLeave(rejectTarget.id, rejectNote.trim())
      showToast(result.message, 'warning')
      setRejectTarget(null)
      setRejectNote('')
      await loadLeaves(statusFilter)
    } catch (err) {
      showToast(err.message || 'Failed to reject leave.', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (!canAccess) {
    return (
      <div className="card" style={{ padding: 24 }}>
        <p>You do not have permission to view leave requests.</p>
      </div>
    )
  }

  if (loading && !data) {
    return <div className="card" style={{ padding: 24 }}>Loading leave requests...</div>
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
          <h2>Leave Requests</h2>
          <p className="text-muted text-sm mt-1">Review and approve employee leave applications</p>
        </div>
        {pendingCount > 0 && (
          <span className="badge badge-amber" style={{ fontSize: 13, padding: '6px 12px' }}>
            <i className="fa-solid fa-calendar-days" style={{ marginRight: 5 }} />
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
                <th>Type</th>
                <th>Dates</th>
                <th>Days</th>
                <th>Reason</th>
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
                    <span className="badge badge-blue">{item.leaveTypeLabel}</span>
                  </td>
                  <td style={{ fontSize: 13 }}>{formatDateRange(item.fromDate, item.toDate)}</td>
                  <td>{item.totalDays}</td>
                  <td className="reason-cell">{item.reason || '—'}</td>
                  <td>
                    <span className={`badge ${STATUS_BADGE[item.status] ?? 'badge-gray'}`}>
                      {item.status ? item.status.charAt(0).toUpperCase() + item.status.slice(1) : '—'}
                    </span>
                    {item.approvedByName && (
                      <div className="review-meta">by {item.approvedByName}</div>
                    )}
                    {item.rejectionReason && (
                      <div className="review-note">{item.rejectionReason}</div>
                    )}
                  </td>
                  <td>
                    {item.status === 'pending' && canApprove ? (
                      <div className="action-stack" style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-success btn-xs"
                          onClick={() => handleApprove(item)}
                          disabled={saving}
                        >
                          <i className="fa-solid fa-check" /> Approve
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-xs"
                          onClick={() => {
                            setRejectTarget(item)
                            setRejectNote('')
                          }}
                          disabled={saving}
                        >
                          <i className="fa-solid fa-xmark" /> Reject
                        </button>
                      </div>
                    ) : item.status === 'pending' ? (
                      <span className="text-muted text-sm">View only</span>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={7} className="empty-row">
                    <i className="fa-solid fa-inbox" />
                    No leave requests found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <RejectModal
        open={!!rejectTarget}
        target={rejectTarget}
        rejectNote={rejectNote}
        setRejectNote={setRejectNote}
        saving={saving}
        onClose={() => {
          setRejectTarget(null)
          setRejectNote('')
        }}
        onSubmit={handleReject}
      />
    </div>
  )
}
