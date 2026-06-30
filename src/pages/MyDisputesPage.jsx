import { useCallback, useEffect, useState } from 'react'
import Toast from '../components/Toast'
import { fetchMyDisputes, submitDispute } from '../services/myDisputesApi'
import '../styles/time-requests-admin-page.css'
import '../styles/company-settings-page.css'

const DISPUTE_TYPES = [
  { value: 'missed_clockin', label: 'Missed Clock-In' },
  { value: 'missed_clockout', label: 'Missed Clock-Out' },
  { value: 'wrong_hours', label: 'Wrong Hours Calculated' },
  { value: 'wrong_break', label: 'Wrong Break Deduction' },
  { value: 'other', label: 'Other' },
]

const STATUS_BADGE = {
  open: 'badge-amber',
  under_review: 'badge-blue',
  resolved: 'badge-green',
  rejected: 'badge-red',
}

const EMPTY_FORM = {
  disputeDate: '',
  type: 'missed_clockin',
  description: '',
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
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

export default function MyDisputesPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [saving, setSaving] = useState(false)
  const [showSubmit, setShowSubmit] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)

  const maxDate = new Date().toISOString().slice(0, 10)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchMyDisputes()
      setData(result)
    } catch (err) {
      setError(err.message || 'Failed to load disputes.')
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

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    try {
      const result = await submitDispute({
        disputeDate: form.disputeDate,
        type: form.type,
        description: form.description,
      })
      showToast(result.message)
      setShowSubmit(false)
      setForm(EMPTY_FORM)
      await load()
    } catch (err) {
      showToast(err.message || 'Failed to submit dispute.', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (loading && !data) {
    return <div className="card" style={{ padding: 24 }}>Loading disputes...</div>
  }

  if (error && !data) {
    return <div className="card" style={{ padding: 24 }}><p>{error}</p></div>
  }

  const items = data?.items ?? []

  return (
    <div className="time-requests-admin-page company-settings-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="section-header mb-3">
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 600 }}>My Attendance Disputes</h2>
          <p className="text-muted text-sm mt-1">Report discrepancies in your attendance records</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowSubmit(true)}>
          <i className="fa-solid fa-plus" /> Submit Dispute
        </button>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Description</th>
                <th>Status</th>
                <th>Resolution</th>
                <th>Submitted</th>
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr key={row.id}>
                  <td>{formatDate(row.disputeDate)}</td>
                  <td>{row.typeLabel || row.type}</td>
                  <td style={{ maxWidth: 220 }}>{row.description}</td>
                  <td>
                    <span className={`badge ${STATUS_BADGE[row.status] ?? 'badge-gray'}`}>
                      {row.statusLabel || row.status}
                    </span>
                  </td>
                  <td>
                    {row.resolutionNotes ? (
                      <>
                        <span className="text-sm">{row.resolutionNotes}</span>
                        {row.resolvedByName && (
                          <div className="text-muted text-sm">by {row.resolvedByName}</div>
                        )}
                      </>
                    ) : '—'}
                  </td>
                  <td className="text-muted text-sm">{formatDate(row.createdAt)}</td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 30, color: 'var(--gray-400)' }}>
                    No disputes submitted yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={showSubmit}
        onClose={() => setShowSubmit(false)}
        title="Submit Attendance Dispute"
        footer={(
          <div className="tr-modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setShowSubmit(false)}>Cancel</button>
            <button type="submit" form="submit-dispute-form" className="btn btn-primary" disabled={saving}>
              <i className="fa-solid fa-paper-plane" /> Submit
            </button>
          </div>
        )}
      >
        <form id="submit-dispute-form" onSubmit={handleSubmit}>
          <div className="tr-modal-body">
            <div className="form-group">
              <label className="form-label">Dispute Date <span className="req">*</span></label>
              <input
                type="date"
                className="form-control"
                required
                max={maxDate}
                value={form.disputeDate}
                onChange={(e) => setForm((p) => ({ ...p, disputeDate: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Dispute Type <span className="req">*</span></label>
              <select
                className="form-select"
                required
                value={form.type}
                onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
              >
                {DISPUTE_TYPES.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Description <span className="req">*</span></label>
              <textarea
                className="form-control"
                rows={4}
                required
                placeholder="Describe the issue clearly, including the expected correct values…"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
          </div>
        </form>
      </Modal>
    </div>
  )
}
