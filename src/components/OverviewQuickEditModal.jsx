import { useEffect, useState } from 'react'
import AttendanceModal from './AttendanceModal'
import { createAttendance, updateAttendance } from '../services/attendanceApi'

function combineDateTime(date, time) {
  if (!date || !time) return null
  return new Date(`${date}T${time}:00`).toISOString()
}

function extractTime(value) {
  if (!value) return ''
  if (value.includes('T')) return value.slice(11, 16)
  return value.slice(0, 5)
}

export default function OverviewQuickEditModal({
  open,
  onClose,
  onSaved,
  mode = 'edit',
  row,
  date,
}) {
  const [clockIn, setClockIn] = useState('09:00')
  const [clockOut, setClockOut] = useState('17:00')
  const [status, setStatus] = useState('present')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const isEdit = mode === 'edit'

  useEffect(() => {
    if (!open) return
    setError('')
    if (isEdit && row) {
      setClockIn(extractTime(row.clockIn) || '09:00')
      setClockOut(extractTime(row.clockOut) || '')
      setStatus(row.rawStatus || row.status || 'present')
      setNotes(row.notes || '')
    } else {
      setClockIn('09:00')
      setClockOut('17:00')
      setStatus('present')
      setNotes('')
    }
  }, [open, isEdit, row])

  async function handleSubmit(event) {
    event.preventDefault()
    if (!date || !row?.employee?.id) return

    setSaving(true)
    setError('')

    try {
      const payload = {
        userId: row.employee.id,
        date,
        clockIn: combineDateTime(date, clockIn),
        clockOut: clockOut ? combineDateTime(date, clockOut) : null,
        status,
        notes: notes || null,
      }

      if (isEdit && row.attendanceId) {
        await updateAttendance(row.attendanceId, { ...payload, id: row.attendanceId })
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

  const title = isEdit
    ? `Edit — ${row?.employee?.name} (${date})`
    : `Add — ${row?.employee?.name} (${date})`

  return (
    <AttendanceModal open={open} onClose={onClose} maxWidth={500}>
      <div className="att-modal-header att-modal-header-primary">
        <div className="att-modal-title">{title}</div>
        <button type="button" className="att-modal-close att-modal-close-light" onClick={onClose} aria-label="Close">
          &times;
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="att-modal-body">
          <div className="ov-quick-info">
            <i className="fa-solid fa-calendar-day" aria-hidden="true" />
            {row?.employee?.name} · {date}
          </div>

          <div className="ov-quick-grid">
            <div className="form-group">
              <label className="form-label">Clock In</label>
              <input type="time" className="form-control" value={clockIn} onChange={(e) => setClockIn(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Clock Out</label>
              <input type="time" className="form-control" value={clockOut} onChange={(e) => setClockOut(e.target.value)} />
            </div>
          </div>

          <div className="ov-quick-grid">
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-select" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="half_day">Half Day</option>
                <option value="on_leave">On Leave</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <input type="text" className="form-control" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional notes" />
            </div>
          </div>

          {error && <div className="error-banner">{error}</div>}
        </div>

        <div className="att-modal-footer">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <i className="fa-solid fa-floppy-disk" aria-hidden="true" />
            {saving ? 'Saving...' : (isEdit ? 'Save Changes' : 'Add Attendance')}
          </button>
        </div>
      </form>
    </AttendanceModal>
  )
}
