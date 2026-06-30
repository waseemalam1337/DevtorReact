import { useEffect, useState } from 'react'
import AttendanceModal from './AttendanceModal'
import { createAttendance, fetchAttendanceDetail, updateAttendance } from '../services/attendanceApi'
import {
  formatEditDateLabel,
  getDayAttendanceId,
  toFormStatus,
} from '../utils/normalizeAttendanceDetail'

function toDatetimeLocal(date, time) {
  if (!date) return ''
  if (!time) return ''
  const t = String(time).length >= 5 ? String(time).slice(0, 5) : time
  return `${date}T${t}`
}

function toDatetimeLocalFromIso(iso) {
  if (!iso) return ''
  const normalized = iso.includes('T') ? iso : iso.replace(' ', 'T')
  return normalized.slice(0, 16)
}

function parseDatetimeLocal(value) {
  if (!value) return null
  return new Date(value).toISOString()
}

export default function AttendanceEditModal({
  open,
  onClose,
  onSaved,
  onAddMissingPunch,
  day,
}) {
  const attendanceId = getDayAttendanceId(day)
  const isEdit = Boolean(attendanceId)
  const [clockIn, setClockIn] = useState('')
  const [clockOut, setClockOut] = useState('')
  const [status, setStatus] = useState('present')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open || !day) return

    let cancelled = false
    setError('')
    setLoading(isEdit)

    async function loadForm() {
      if (isEdit && attendanceId) {
        try {
          const detail = await fetchAttendanceDetail(attendanceId)
          if (cancelled) return
          setClockIn(toDatetimeLocalFromIso(detail.clockInAt) || toDatetimeLocal(day.date, detail.clockIn))
          setClockOut(toDatetimeLocalFromIso(detail.clockOutAt) || toDatetimeLocal(day.date, detail.clockOut))
          setStatus(toFormStatus(detail.status ?? day.status))
          setNotes(detail.notes ?? '')
        } catch (err) {
          if (!cancelled) {
            setClockIn(toDatetimeLocal(day.date, day.clockIn))
            setClockOut(toDatetimeLocal(day.date, day.clockOut))
            setStatus(toFormStatus(day.status))
            setNotes('')
            setError(err.message || 'Failed to load attendance.')
          }
        } finally {
          if (!cancelled) setLoading(false)
        }
        return
      }

      setClockIn(`${day.date}T09:00`)
      setClockOut(`${day.date}T17:00`)
      setStatus('present')
      setNotes('')
      setLoading(false)
    }

    loadForm()
    return () => {
      cancelled = true
    }
  }, [open, day, isEdit, attendanceId])

  async function handleSubmit(event) {
    event.preventDefault()
    if (!day) return

    setSaving(true)
    setError('')

    const payload = {
      userId: day.employeeId,
      date: day.date,
      clockIn: parseDatetimeLocal(clockIn),
      clockOut: parseDatetimeLocal(clockOut),
      status,
      notes: notes || null,
    }

    try {
      if (isEdit && attendanceId) {
        await updateAttendance(attendanceId, payload)
      } else {
        await createAttendance(payload)
      }
      onSaved?.()
      onClose()
    } catch (err) {
      setError(err.message || 'Failed to save attendance.')
    } finally {
      setSaving(false)
    }
  }

  function handleAddMissingPunch() {
    onAddMissingPunch?.(day)
  }

  const dateLabel = formatEditDateLabel(day?.date)
  const title = isEdit ? `Edit — ${dateLabel}` : `Add Attendance — ${day?.date ?? ''}`

  return (
    <AttendanceModal open={open} onClose={onClose} maxWidth={460}>
      <div className="att-modal-header">
        <div className="att-modal-title">{title}</div>
        <button type="button" className="att-modal-close" onClick={onClose} aria-label="Close">
          &times;
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="att-modal-body">
          {loading && <div className="text-muted text-sm" style={{ marginBottom: 12 }}>Loading...</div>}
          {error && <div className="error-banner" style={{ marginBottom: 12 }}>{error}</div>}

          {isEdit && (
            <div className="att-edit-warning">
              <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
              Editing sets the primary clock-in/out. To insert time <em>within</em> gaps use{' '}
              <button type="button" className="att-edit-warning-link" onClick={handleAddMissingPunch}>
                Add Missing Punch
              </button>.
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Clock In</label>
            <input
              type="datetime-local"
              className="form-control"
              value={clockIn}
              onChange={(e) => setClockIn(e.target.value)}
              disabled={loading || saving}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Clock Out</label>
            <input
              type="datetime-local"
              className="form-control"
              value={clockOut}
              onChange={(e) => setClockOut(e.target.value)}
              disabled={loading || saving}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              disabled={loading || saving}
            >
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="half_day">Half Day</option>
              <option value="on_leave">On Leave</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea
              className="form-control"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional note…"
              disabled={loading || saving}
            />
          </div>
        </div>

        <div className="att-modal-footer att-modal-footer-split">
          {isEdit ? (
            <button
              type="button"
              className="btn btn-outline"
              onClick={handleAddMissingPunch}
              disabled={loading || saving}
            >
              <i className="fa-solid fa-circle-plus" aria-hidden="true" /> Add Missing Punch
            </button>
          ) : (
            <span />
          )}
          <div className="att-modal-footer-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading || saving}>
              <i className="fa-solid fa-floppy-disk" aria-hidden="true" />
              {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Attendance'}
            </button>
          </div>
        </div>
      </form>
    </AttendanceModal>
  )
}
