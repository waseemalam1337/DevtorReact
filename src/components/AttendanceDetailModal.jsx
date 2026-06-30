import { useEffect, useMemo, useState } from 'react'
import AttendanceModal from './AttendanceModal'
import AttendanceTimeline from './AttendanceTimeline'
import { addAttendancePunch, fetchAttendanceDetail } from '../services/attendanceApi'
import {
  buildTimelineEvents,
  calcActiveNetSeconds,
  fmtDur,
  formatNetWorked,
} from '../utils/attendanceTimeline'

const PUNCH_TYPES = [
  { value: 'work', label: '✅ Work Time (missing clock-in/out)', isWork: true },
  { value: 'lunch', label: '☕ Lunch Break', isWork: false },
  { value: 'short', label: '⏸ Short Break', isWork: false },
  { value: 'prayer', label: '🕌 Prayer Break', isWork: false },
  { value: 'other', label: '📌 Other Break / Note', isWork: false },
]

function defaultPunchTimes(dateStr) {
  const date = dateStr ?? ''
  return { in: `${date}T09:00`, out: `${date}T10:00` }
}

export default function AttendanceDetailModal({ attendanceId, open, onClose, onSaved, canEdit = false }) {
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [liveNet, setLiveNet] = useState(null)

  const [entryType, setEntryType] = useState('work')
  const [punchIn, setPunchIn] = useState('')
  const [punchOut, setPunchOut] = useState('')
  const [punchNote, setPunchNote] = useState('')
  const [punchError, setPunchError] = useState('')
  const [punchSaving, setPunchSaving] = useState(false)

  const timelineEvents = useMemo(
    () => (detail ? buildTimelineEvents(detail) : []),
    [detail],
  )

  const punchType = PUNCH_TYPES.find((t) => t.value === entryType) ?? PUNCH_TYPES[0]

  function loadDetail() {
    if (!attendanceId) return Promise.resolve()
    setLoading(true)
    setError('')
    return fetchAttendanceDetail(attendanceId)
      .then((data) => {
        setDetail(data)
        const defaults = defaultPunchTimes(data.date)
        setPunchIn(defaults.in)
        setPunchOut(defaults.out)
        setPunchNote('')
        setPunchError('')
        setEntryType('work')
      })
      .catch((err) => setError(err.message || 'Failed to load details.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    if (!open || !attendanceId) return
    loadDetail()
  }, [open, attendanceId])

  useEffect(() => {
    if (!open || !detail?.isActive) {
      setLiveNet(null)
      return undefined
    }

    const tick = () => setLiveNet(fmtDur(calcActiveNetSeconds(detail)))
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [open, detail])

  async function handleAddPunch(event) {
    event.preventDefault()
    if (!detail) return

    setPunchSaving(true)
    setPunchError('')

    try {
      await addAttendancePunch(detail.id, {
        punchIn: new Date(punchIn).toISOString(),
        punchOut: new Date(punchOut).toISOString(),
        entryType,
        adminNote: punchNote,
      })
      await loadDetail()
      onSaved?.()
    } catch (err) {
      setPunchError(err.message || 'Failed to add entry.')
    } finally {
      setPunchSaving(false)
    }
  }

  const netWorked = detail?.isActive
    ? (liveNet ?? '—')
    : formatNetWorked(detail)

  const showForcedNotice = detail?.notes?.toLowerCase().includes('forced')

  return (
    <AttendanceModal open={open} onClose={onClose} maxWidth={600}>
      <div className="att-modal-header">
        <div>
          <div className="att-modal-title">{detail?.dateLabel ?? 'Attendance Detail'}</div>
          {detail?.subtitle && (
            <div className="att-modal-subtitle">{detail.subtitle}</div>
          )}
        </div>
        <button type="button" className="att-modal-close" onClick={onClose} aria-label="Close">
          &times;
        </button>
      </div>

      {loading && <div className="att-modal-body empty-state">Loading...</div>}
      {error && <div className="att-modal-body error-banner">{error}</div>}

      {detail && !loading && (
        <>
          <div className="att-summary-strip">
            <div className="att-summary-cell">
              <div className="att-summary-label">First In</div>
              <div className="att-summary-value">{detail.firstIn ?? detail.clockIn ?? '—'}</div>
            </div>
            <div className="att-summary-cell">
              <div className="att-summary-label">Last Out</div>
              <div className="att-summary-value">
                {detail.isActive ? 'Active' : (detail.lastOut ?? detail.clockOut ?? '—')}
              </div>
            </div>
            <div className="att-summary-cell">
              <div className="att-summary-label">Net Worked</div>
              <div className="att-summary-value att-summary-primary">{netWorked}</div>
            </div>
          </div>

          {detail.shift && (
            <div className="att-shift-bar">
              <i className="fa-solid fa-clock" aria-hidden="true" />
              <span>
                <strong>{detail.shift.name}</strong>
                {detail.shift.start && detail.shift.end && (
                  <> &nbsp;·&nbsp; {detail.shift.start} – {detail.shift.end}</>
                )}
              </span>
            </div>
          )}

          {(detail.isLate || detail.isLeaveEarly) && (
            <div className="att-violations">
              {detail.isLate && (
                <div className="att-violation-box late">
                  <i className="fa-solid fa-clock" aria-hidden="true" />
                  <strong>Tardy</strong> — arrived {detail.lateMinutes} min late
                </div>
              )}
              {detail.isLeaveEarly && (
                <div className="att-violation-box leave-early">
                  <i className="fa-solid fa-person-walking-arrow-right" aria-hidden="true" />
                  <strong>Leave Early</strong> — left {detail.leaveEarlyMinutes} min early
                </div>
              )}
            </div>
          )}

          <div className="att-timeline-wrap">
            {showForcedNotice && (
              <div className="att-forced-notice">
                <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
                Clock-out was <strong>force-set by HR/Admin</strong>: {detail.notes}
              </div>
            )}
            <AttendanceTimeline events={timelineEvents} />
          </div>

          {(detail.canEditPunch || canEdit) && (
            <div className="att-punch-section">
              <div className="att-punch-title">
                <i className="fa-solid fa-circle-plus" aria-hidden="true" /> Add Time Entry
              </div>
              <p className="att-punch-desc text-muted text-sm">
                Add any missing work time or break. Overlapping times with existing work sessions are rejected.{' '}
                <strong>Reason is mandatory.</strong>
              </p>

              <form onSubmit={handleAddPunch}>
                <div className="form-group">
                  <label className="form-label">
                    Entry Type <span className="att-required">*</span>
                  </label>
                  <select
                    className="form-select"
                    value={entryType}
                    onChange={(e) => setEntryType(e.target.value)}
                  >
                    {PUNCH_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                  <div className={`att-punch-hint${punchType.isWork ? ' work' : ' break'}`}>
                    {punchType.isWork ? (
                      <>This time will be <strong>added to worked hours</strong>.</>
                    ) : (
                      <>This will be recorded as a <strong>{entryType} break</strong> and <strong>deducted</strong> from worked hours.</>
                    )}
                  </div>
                </div>

                <div className="att-punch-grid">
                  <div className="form-group">
                    <label className="form-label">
                      From (Time In) <span className="att-required">*</span>
                    </label>
                    <input
                      type="datetime-local"
                      className="form-control"
                      value={punchIn}
                      onChange={(e) => setPunchIn(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      To (Time Out) <span className="att-required">*</span>
                    </label>
                    <input
                      type="datetime-local"
                      className="form-control"
                      value={punchOut}
                      onChange={(e) => setPunchOut(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Reason / Comment <span className="att-required">*</span>{' '}
                    <span className="text-muted" style={{ fontWeight: 400 }}>(saved in audit trail)</span>
                  </label>
                  <textarea
                    className="form-control"
                    rows={2}
                    value={punchNote}
                    onChange={(e) => setPunchNote(e.target.value)}
                    placeholder="e.g. Employee was working on-site but system was down. Verified by manager."
                    required
                  />
                </div>

                {punchError && (
                  <div className="att-punch-error">
                    <i className="fa-solid fa-circle-exclamation" aria-hidden="true" /> {punchError}
                  </div>
                )}

                <button type="submit" className="btn btn-primary btn-block" disabled={punchSaving}>
                  <i className="fa-solid fa-plus" aria-hidden="true" />
                  {punchSaving ? 'Adding...' : 'Add Entry'}
                </button>
              </form>
            </div>
          )}
        </>
      )}
    </AttendanceModal>
  )
}
