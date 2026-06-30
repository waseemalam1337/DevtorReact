import { useEffect, useState } from 'react'
import AttendanceModal from './AttendanceModal'
import { forceClockOut } from '../services/attendanceApi'
import { getDayAttendanceId } from '../utils/normalizeAttendanceDetail'

function defaultClockOutValue(dateStr) {
  if (!dateStr) return ''
  const today = new Date().toISOString().slice(0, 10)
  if (dateStr === today) {
    const now = new Date()
    const h = String(now.getHours()).padStart(2, '0')
    const m = String(now.getMinutes()).padStart(2, '0')
    return `${dateStr}T${h}:${m}`
  }
  return `${dateStr}T18:00`
}

function parseDatetimeLocal(value) {
  if (!value) return null
  return new Date(value).toISOString()
}

export default function ForceClockOutModal({ open, onClose, onSaved, day, employeeName }) {
  const [clockOut, setClockOut] = useState('')
  const [notes, setNotes] = useState('Forced clock-out by HR/Admin')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open || !day) return
    setClockOut(defaultClockOutValue(day.date))
    setNotes('Forced clock-out by HR/Admin')
    setError('')
  }, [open, day])

  async function handleSubmit(event) {
    event.preventDefault()
    const attendanceId = getDayAttendanceId(day)
    if (!attendanceId) {
      setError('Attendance record not found.')
      return
    }

    setSaving(true)
    setError('')

    try {
      await forceClockOut(attendanceId, {
        clockOut: parseDatetimeLocal(clockOut),
        notes: notes || 'Forced clock-out by HR/Admin',
      })
      onSaved?.()
      onClose()
    } catch (err) {
      setError(err.message || 'Failed to force clock-out.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AttendanceModal open={open} onClose={onClose} maxWidth={440}>
      <div className="att-modal-header att-modal-header-warning">
        <div className="att-modal-title">
          <i className="fa-solid fa-right-from-bracket" aria-hidden="true" /> Force Clock-Out
        </div>
        <button type="button" className="att-modal-close" onClick={onClose} aria-label="Close">
          &times;
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="att-modal-body">
          <div className="att-fco-info">
            <div className="att-fco-name">{employeeName}</div>
            <div className="att-fco-meta text-muted text-sm">
              Date: <strong>{day?.date}</strong>
              {day?.clockIn && (
                <> · Clocked in at: <strong>{day.clockIn}</strong></>
              )}
            </div>
            <div className="att-fco-hint">
              <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
              Employee has no clock-out recorded. Set the correct clock-out time below.
            </div>
          </div>

          {error && <div className="error-banner" style={{ marginBottom: 12 }}>{error}</div>}

          <div className="form-group">
            <label className="form-label">
              Clock-Out Time <span className="att-required">*</span>
            </label>
            <input
              type="datetime-local"
              className="form-control"
              value={clockOut}
              onChange={(e) => setClockOut(e.target.value)}
              required
              disabled={saving}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Reason / Note</label>
            <input
              type="text"
              className="form-control"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Employee forgot to clock out"
              disabled={saving}
            />
          </div>
        </div>
        <div className="att-modal-footer">
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-warning" disabled={saving}>
            <i className="fa-solid fa-right-from-bracket" aria-hidden="true" />
            {saving ? 'Saving...' : 'Set Clock-Out'}
          </button>
        </div>
      </form>
    </AttendanceModal>
  )
}
