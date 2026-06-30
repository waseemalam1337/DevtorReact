import { useCallback, useEffect, useState } from 'react'
import Toast from '../components/Toast'
import {
  fetchDisputesAdmin,
  updateDispute,
} from '../services/disputesAdminApi'
import { getInitials } from '../utils/roles'
import { canViewPage } from '../utils/permissions'
import '../styles/time-requests-admin-page.css'
import '../styles/dashboard.css'
import '../styles/company-settings-page.css'

const STATUS_TABS = [
  { id: '', label: 'All' },
  { id: 'open', label: 'Open' },
  { id: 'under_review', label: 'Under Review' },
  { id: 'resolved', label: 'Resolved' },
  { id: 'rejected', label: 'Rejected' },
]

const STATUS_BADGE = {
  open: 'badge-amber',
  under_review: 'badge-blue',
  resolved: 'badge-green',
  rejected: 'badge-red',
}

const STATUS_OPTIONS = [
  { value: 'open', label: 'Open' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'rejected', label: 'Rejected' },
]

function getStatusFromQuery() {
  const status = new URLSearchParams(window.location.search).get('status') ?? ''
  return STATUS_TABS.some((tab) => tab.id === status) ? status : ''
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

function UpdateModal({ open, target, form, setForm, saving, onClose, onSubmit }) {
  if (!open || !target) return null

  return (
    <div className="tr-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="tr-modal" onClick={(e) => e.stopPropagation()}>
        <div className="tr-modal-header" style={{ background: 'var(--primary)' }}>
          <div className="tr-modal-header-row">
            <div className="tr-modal-title">Update Dispute</div>
            <button type="button" className="tr-modal-close" onClick={onClose} aria-label="Close">&times;</button>
          </div>
        </div>
        <form onSubmit={onSubmit}>
          <div className="tr-modal-body">
            <div
              style={{
                background: 'var(--gray-50)',
                borderRadius: 'var(--radius)',
                padding: 12,
                fontSize: 13,
                marginBottom: 16,
                color: 'var(--gray-700)',
              }}
            >
              <strong>{target.employeeName}</strong> — {formatDisplayDate(target.disputeDate)}
              <br />
              {target.description}
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={form.status}
                onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Resolution Notes</label>
              <textarea
                className="form-control"
                rows={3}
                value={form.resolutionNotes}
                onChange={(e) => setForm((prev) => ({ ...prev, resolutionNotes: e.target.value }))}
                placeholder="Describe the action taken or resolution…"
              />
            </div>
          </div>
          <div className="tr-modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Update Dispute'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function DisputesAdminPage({ user }) {
  const canAccess = canViewPage(user, 'disputes_admin')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [statusFilter, setStatusFilter] = useState(getStatusFromQuery)
  const [saving, setSaving] = useState(false)
  const [updateTarget, setUpdateTarget] = useState(null)
  const [updateForm, setUpdateForm] = useState({ status: 'open', resolutionNotes: '' })

  const loadDisputes = useCallback(async (status) => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchDisputesAdmin({ status: status || undefined })
      setData(result)
    } catch (err) {
      setError(err.message || 'Failed to load disputes.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!canAccess) return
    const status = getStatusFromQuery()
    setStatusFilter(status)
    loadDisputes(status)
  }, [canAccess, loadDisputes])

  function showToast(message, type = 'success') {
    setToast({ message, type })
  }

  function handleStatusChange(status) {
    setStatusFilter(status)
    syncStatusQuery(status)
    loadDisputes(status)
  }

  function openUpdate(item) {
    setUpdateTarget(item)
    setUpdateForm({
      status: item.status || 'open',
      resolutionNotes: item.resolutionNotes || '',
    })
  }

  async function handleUpdate(event) {
    event.preventDefault()
    if (!updateTarget) return

    setSaving(true)
    try {
      const result = await updateDispute(updateTarget.id, {
        status: updateForm.status,
        resolutionNotes: updateForm.resolutionNotes || null,
      })
      showToast(result.message)
      setUpdateTarget(null)
      await loadDisputes(statusFilter)
    } catch (err) {
      showToast(err.message || 'Failed to update dispute.', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (!canAccess) {
    return (
      <div className="card" style={{ padding: 24 }}>
        <p>You do not have permission to view disputes.</p>
      </div>
    )
  }

  if (loading && !data) {
    return <div className="card" style={{ padding: 24 }}>Loading disputes...</div>
  }

  if (error && !data) {
    return <div className="card" style={{ padding: 24 }}><p>{error}</p></div>
  }

  const items = data?.items ?? []
  const canManage = data?.canManage ?? false

  return (
    <div className="time-requests-admin-page company-settings-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="section-header">
        <div>
          <h2>Attendance Disputes</h2>
          <p className="text-muted text-sm mt-1">Review and resolve employee attendance disputes</p>
        </div>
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
                <th>Description</th>
                <th>Status</th>
                <th>Resolution</th>
                <th>Action</th>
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
                  <td>{formatDisplayDate(item.disputeDate)}</td>
                  <td>{item.typeLabel}</td>
                  <td className="reason-cell">{item.description}</td>
                  <td>
                    <span className={`badge ${STATUS_BADGE[item.status] ?? 'badge-gray'}`}>
                      {item.statusLabel}
                    </span>
                  </td>
                  <td style={{ fontSize: 13 }}>
                    {item.resolutionNotes || '—'}
                    {item.resolvedByName && (
                      <div className="review-meta">by {item.resolvedByName}</div>
                    )}
                  </td>
                  <td>
                    {canManage ? (
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={() => openUpdate(item)}
                      >
                        Update
                      </button>
                    ) : (
                      <span className="text-muted text-sm">View only</span>
                    )}
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={7} className="empty-row">
                    <i className="fa-solid fa-inbox" />
                    No disputes found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <UpdateModal
        open={!!updateTarget}
        target={updateTarget}
        form={updateForm}
        setForm={setUpdateForm}
        saving={saving}
        onClose={() => setUpdateTarget(null)}
        onSubmit={handleUpdate}
      />
    </div>
  )
}
