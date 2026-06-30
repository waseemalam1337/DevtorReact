import { useCallback, useEffect, useMemo, useState } from 'react'
import Toast from '../components/Toast'
import {
  cancelTimeRequest,
  fetchMyTimeRequests,
  submitTimeRequest,
} from '../services/timeRequestsApi'
import '../styles/time-requests-admin-page.css'
import '../styles/company-settings-page.css'
import '../styles/fbr-payments-page.css'

const ENTRY_TYPES = [
  { value: 'work', label: 'Work Time (missing clock-in / clock-out)' },
  { value: 'lunch', label: 'Lunch Break' },
  { value: 'short', label: 'Short Break' },
  { value: 'prayer', label: 'Prayer Break' },
  { value: 'other', label: 'Other Break' },
]

const STATUS_BADGE = {
  pending: 'badge-amber',
  approved: 'badge-green',
  rejected: 'badge-red',
}

const EMPTY_FORM = {
  entryType: 'work',
  requestDate: new Date().toISOString().slice(0, 10),
  punchIn: '',
  punchOut: '',
  reason: '',
}

function Modal({ open, onClose, title, children, footer }) {
  if (!open) return null
  return (
    <div className="tr-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="tr-modal" style={{ maxWidth: 500 }} onClick={(e) => e.stopPropagation()}>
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

function getTypeHint(entryType) {
  if (entryType === 'work') {
    return {
      background: 'var(--success-light)',
      color: 'var(--success)',
      html: 'This time will be <strong>added to your worked hours</strong>.',
      inLabel: 'Clock-In Time',
      outLabel: 'Clock-Out Time',
    }
  }

  const label = entryType.charAt(0).toUpperCase() + entryType.slice(1)
  return {
    background: 'var(--warning-light)',
    color: 'var(--warning)',
    html: `This will be recorded as a <strong>${label} Break</strong> and deducted from worked hours.`,
    inLabel: 'Break Start Time',
    outLabel: 'Break End Time',
  }
}

function formatDurationPreview(date, punchIn, punchOut) {
  if (!date || !punchIn || !punchOut) return null
  const start = new Date(`${date}T${punchIn}`)
  const end = new Date(`${date}T${punchOut}`)
  const diff = (end - start) / 60000
  if (diff <= 0) return { text: 'Invalid (end must be after start)', invalid: true }
  const h = Math.floor(diff / 60)
  const m = diff % 60
  const text = `${h > 0 ? `${h}h ` : ''}${m > 0 ? `${m}m` : ''}`.trim() || '0m'
  return { text, invalid: false }
}

export default function TimeRequestsPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [saving, setSaving] = useState(false)
  const [showSubmit, setShowSubmit] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchMyTimeRequests()
      setData(result)
    } catch (err) {
      setError(err.message || 'Failed to load time requests.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const typeHint = useMemo(() => getTypeHint(form.entryType), [form.entryType])
  const durationPreview = useMemo(
    () => formatDurationPreview(form.requestDate, form.punchIn, form.punchOut),
    [form.requestDate, form.punchIn, form.punchOut],
  )

  function showToast(message, type = 'success') {
    setToast({ message, type })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    try {
      const result = await submitTimeRequest({
        requestDate: form.requestDate,
        punchIn: form.punchIn,
        punchOut: form.punchOut,
        entryType: form.entryType,
        reason: form.reason,
      })
      showToast(result.message)
      setShowSubmit(false)
      setForm(EMPTY_FORM)
      await load()
    } catch (err) {
      showToast(err.message || 'Failed to submit request.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleCancel(id) {
    if (!window.confirm('Cancel this request?')) return
    try {
      const result = await cancelTimeRequest(id)
      showToast(result.message, 'warning')
      await load()
    } catch (err) {
      showToast(err.message || 'Failed to cancel request.', 'error')
    }
  }

  if (loading && !data) {
    return <div className="card" style={{ padding: 24 }}>Loading missing time requests...</div>
  }

  if (error && !data) {
    return <div className="card" style={{ padding: 24 }}><p>{error}</p></div>
  }

  const requests = data?.requests ?? []

  return (
    <div className="time-requests-admin-page company-settings-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="section-header mb-3">
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 600 }}>Missing Time Requests</h2>
          <p className="text-muted text-sm mt-1">Request HR to add missing work time or break entries to your attendance</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowSubmit(true)}>
          <i className="fa-solid fa-plus" /> New Request
        </button>
      </div>

      <div style={{ background: 'var(--primary-light)', border: '1px solid #bfdbfe', borderRadius: 'var(--radius-lg)', padding: '14px 18px', marginBottom: 20, fontSize: 13.5, color: 'var(--primary)' }}>
        <i className="fa-solid fa-circle-info" style={{ marginRight: 8 }} />
        Use this form if you forgot to clock in/out, or if the system missed your punch. You can also request correction of break time. HR will review and apply the correction if approved.
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="card-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="card-title">My Requests</div>
          <div className="text-muted text-sm">{data?.totalCount ?? 0} total</div>
        </div>

        {requests.length > 0 ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Time</th>
                  <th>Duration</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Review Note</th>
                  <th>Submitted</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {requests.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.requestDate}</strong><br />
                      <span className="text-muted text-sm">{row.requestDay}</span>
                    </td>
                    <td><span className={`badge ${row.entryTypeBadge}`}>{row.entryTypeLabel}</span></td>
                    <td style={{ fontFamily: 'var(--mono)', fontSize: 13 }}>{row.timeRange}</td>
                    <td><span className="badge badge-blue">{row.durationLabel}</span></td>
                    <td style={{ maxWidth: 180, fontSize: 13 }}>{row.reason}</td>
                    <td>
                      <span className={`badge ${STATUS_BADGE[row.status] ?? 'badge-gray'}`}>
                        {row.status.charAt(0).toUpperCase() + row.status.slice(1)}
                      </span>
                      {row.reviewedByName && (
                        <div style={{ fontSize: 11, color: 'var(--gray-400)', marginTop: 2 }}>by {row.reviewedByName}</div>
                      )}
                    </td>
                    <td style={{ fontSize: 13, color: 'var(--gray-600)' }}>{row.reviewNote || '—'}</td>
                    <td style={{ fontSize: 12, color: 'var(--gray-400)' }}>{row.submittedAt || '—'}</td>
                    <td>
                      {row.canCancel && (
                        <button type="button" className="btn btn-danger btn-xs" onClick={() => handleCancel(row.id)}>
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)' }}>
            <i className="fa-solid fa-clock-rotate-left" style={{ fontSize: 36, display: 'block', marginBottom: 12 }} />
            <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--gray-600)' }}>No requests yet</div>
            <div className="text-sm mt-1">Submit a request when you have missing clock-in/out or break time</div>
          </div>
        )}
      </div>

      <Modal
        open={showSubmit}
        onClose={() => setShowSubmit(false)}
        title="Request Missing Time"
        footer={(
          <div className="tr-modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setShowSubmit(false)}>Cancel</button>
            <button type="submit" form="submit-time-request-form" className="btn btn-primary" disabled={saving}>
              <i className="fa-solid fa-paper-plane" /> Submit Request
            </button>
          </div>
        )}
      >
        <form id="submit-time-request-form" onSubmit={handleSubmit}>
          <div className="tr-modal-body">
            <div style={{ background: 'var(--warning-light)', borderLeft: '3px solid var(--warning)', borderRadius: '0 var(--radius) var(--radius) 0', padding: '10px 12px', fontSize: 12.5, color: 'var(--warning)', marginBottom: 16 }}>
              <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: 5 }} />
              Only submit for genuine missing punches. False requests may be subject to disciplinary action.
            </div>

            <div className="form-group">
              <label className="form-label">Request Type <span className="req">*</span></label>
              <select className="form-select" required value={form.entryType} onChange={(e) => setForm((p) => ({ ...p, entryType: e.target.value }))}>
                {ENTRY_TYPES.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
              </select>
              <div style={{ marginTop: 6, padding: '8px 10px', borderRadius: 'var(--radius)', fontSize: 12.5, background: typeHint.background, color: typeHint.color }}>
                {form.entryType === 'work' ? (
                  <>This time will be <strong>added to your worked hours</strong>.</>
                ) : (
                  <>This will be recorded as a <strong>{form.entryType.charAt(0).toUpperCase() + form.entryType.slice(1)} Break</strong> and deducted from worked hours.</>
                )}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Date <span className="req">*</span></label>
              <input type="date" className="form-control" required max={new Date().toISOString().slice(0, 10)} value={form.requestDate} onChange={(e) => setForm((p) => ({ ...p, requestDate: e.target.value }))} />
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">{typeHint.inLabel} <span className="req">*</span></label>
                <input type="time" className="form-control" required value={form.punchIn} onChange={(e) => setForm((p) => ({ ...p, punchIn: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">{typeHint.outLabel} <span className="req">*</span></label>
                <input type="time" className="form-control" required value={form.punchOut} onChange={(e) => setForm((p) => ({ ...p, punchOut: e.target.value }))} />
              </div>
            </div>

            {durationPreview && (
              <div style={{ background: 'var(--gray-50)', borderRadius: 'var(--radius)', padding: '10px 12px', fontSize: 12.5, color: 'var(--gray-600)', marginBottom: 12 }}>
                <i className="fa-solid fa-clock" style={{ marginRight: 5, color: 'var(--primary)' }} />
                Duration: <strong style={{ color: durationPreview.invalid ? 'var(--danger)' : 'var(--success)' }}>{durationPreview.text}</strong>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Reason <span className="req">*</span></label>
              <textarea className="form-control" rows={3} required placeholder="Explain why this time was missed — e.g. System was down, forgot to clock in, working off-site, etc." value={form.reason} onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))} />
            </div>
          </div>
        </form>
      </Modal>
    </div>
  )
}
