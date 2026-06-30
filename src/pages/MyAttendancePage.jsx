import { useCallback, useEffect, useState } from 'react'
import LiveClock from '../components/LiveClock'
import Toast from '../components/Toast'
import StatusBadge from '../components/StatusBadge'
import MyAttendanceDayDetailModal from '../components/MyAttendanceDayDetailModal'
import { ElapsedClock, LiveNetHours } from '../components/ElapsedTimer'
import {
  clockIn,
  clockOut,
  endBreak,
  fetchAttendanceCalendar,
  fetchTodayAttendance,
  startBreak,
} from '../services/attendanceApi'
import { capitalize, formatMonthYear } from '../utils/formatters'
import '../styles/attendance-calendar.css'
import '../styles/my-attendance.css'

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const BREAK_TYPES = [
  { value: 'lunch', label: 'Lunch Break' },
  { value: 'prayer', label: 'Prayer Break' },
  { value: 'short', label: 'Short Break' },
  { value: 'other', label: 'Other' },
]

function formatLogDate(dateValue) {
  if (!dateValue) return { main: '—', sub: '' }
  const date = new Date(`${dateValue}T12:00:00`)
  if (Number.isNaN(date.getTime())) return { main: String(dateValue), sub: '' }
  return {
    main: date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
    sub: date.toLocaleDateString('en-GB', { weekday: 'short' }),
  }
}

function breakLabel(type) {
  if (type === 'away') return 'Away'
  return capitalize(type)
}

export default function MyAttendancePage() {
  const now = new Date()
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [year, setYear] = useState(now.getFullYear())
  const [today, setToday] = useState(null)
  const [monthLog, setMonthLog] = useState([])
  const [monthStats, setMonthStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [acting, setActing] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [breakType, setBreakType] = useState('lunch')
  const [detailId, setDetailId] = useState(null)

  const loadPage = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const [todayData, calendar] = await Promise.all([
        fetchTodayAttendance(),
        fetchAttendanceCalendar({ month, year }),
      ])

      setToday(todayData)
      setMonthLog(calendar.records ?? [])
      setMonthStats(calendar.stats ?? null)
    } catch (err) {
      setError(err.message || 'Failed to load attendance.')
    } finally {
      setLoading(false)
    }
  }, [month, year])

  useEffect(() => {
    loadPage()
  }, [loadPage])

  async function runAction(action) {
    setActing(true)
    try {
      const result = await action()
      setToast({ message: result.message, type: 'success' })
      if (result.today) setToday(result.today)
      else await loadPage()
    } catch (err) {
      setToast({ message: err.message || 'Action failed.', type: 'error' })
    } finally {
      setActing(false)
    }
  }

  if (loading) {
    return <div className="empty-state" style={{ padding: 48 }}>Loading attendance...</div>
  }

  if (error) {
    return <div className="error-banner">{error}</div>
  }

  const shiftLabel = today?.shiftName
    ? `${today.shiftName}${today.shiftStart && today.shiftEnd ? ` · ${today.shiftStart}–${today.shiftEnd}` : ''}`
    : null

  const presentCount = monthStats?.present ?? monthStats?.Present ?? 0
  const totalHours = monthStats?.totalHours ?? monthStats?.TotalHours ?? 0
  const absentLeave = (monthStats?.absent ?? monthStats?.Absent ?? 0)
    + (monthStats?.leave ?? monthStats?.Leave ?? 0)

  const visibleBreaks = today?.todayBreaks?.filter(
    (b) => b.breakEnd || b.breakType !== 'away',
  ) ?? []

  return (
    <>
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="my-att-layout">
        <div className="card my-att-clock-card">
          <div className="card-header my-att-card-header">
            <div className="card-title">Today — {today?.dateLabel}</div>
            {shiftLabel && (
              <span className="badge badge-blue">
                <i className="fa-solid fa-clock" style={{ marginRight: 4 }} />
                {shiftLabel}
              </span>
            )}
          </div>

          <div className="my-att-clock-display">
            <LiveClock showDate={false} />
          </div>
          <div className="my-att-short-date">{today?.shortDateLabel}</div>

          {today?.notStarted && (
            <>
              <div className="my-att-status-bar">
                <span className="my-att-status-dot gray" />
                <span className="text-muted">Not clocked in yet</span>
              </div>
              <div className="my-att-actions">
                <button
                  type="button"
                  className="btn btn-success my-att-primary-btn"
                  onClick={() => runAction(clockIn)}
                  disabled={acting}
                >
                  <i className="fa-solid fa-fingerprint" aria-hidden="true" /> Clock In
                </button>
              </div>
            </>
          )}

          {today?.isClockedIn && today?.isOnBreak && (
            <>
              <div className="my-att-status-bar">
                <span className="my-att-status-dot amber" />
                <span style={{ color: 'var(--warning)', fontWeight: 500 }}>On Break</span>
              </div>
              <div style={{ fontSize: 13, color: 'var(--gray-500)', marginBottom: 16 }}>
                {breakLabel(today.openBreak?.breakType)} break started at {today.openBreak?.breakStart}
              </div>
              <div className="my-att-actions">
                <button
                  type="button"
                  className="btn btn-warning"
                  onClick={() => runAction(endBreak)}
                  disabled={acting}
                >
                  <i className="fa-solid fa-play" aria-hidden="true" /> End Break
                </button>
              </div>
            </>
          )}

          {today?.isClockedIn && !today?.isOnBreak && (
            <>
              <div className="my-att-status-bar">
                <span className="my-att-status-dot green" />
                <span style={{ color: 'var(--success)', fontWeight: 500 }}>
                  Working{today.sessionsCount > 0 ? ` · Session ${today.sessionsCount + 1}` : ''}
                </span>
              </div>
              <div className="my-att-first-in">
                First in: <strong>{today.firstInTime ?? today.clockInTime ?? '—'}</strong>
                {today.sessionsCount > 0 && (
                  <>
                    {' '}
                    · <span className="badge badge-blue">{today.sessionsCount + 1} sessions</span>
                  </>
                )}
              </div>
              <ElapsedClock
                completedSeconds={today.completedSeconds}
                sessionStartAt={today.sessionStartAt}
                manualBreakSeconds={today.manualBreakSeconds}
              />
              <div className="my-att-elapsed-label">Total elapsed since first clock-in</div>
              <div className="my-att-net-hours">
                Net worked:{' '}
                <LiveNetHours
                  completedSeconds={today.completedSeconds}
                  sessionStartAt={today.sessionStartAt}
                  manualBreakSeconds={today.manualBreakSeconds}
                  fallback={today.hoursWorked ?? '0h 0m'}
                />
                <div className="my-att-net-sub">Away gaps + actual breaks excluded</div>
              </div>
              <div className="my-att-actions">
                <div className="my-att-break-row">
                  <select
                    className="form-select"
                    value={breakType}
                    onChange={(e) => setBreakType(e.target.value)}
                  >
                    {BREAK_TYPES.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => runAction(() => startBreak(breakType))}
                    disabled={acting}
                  >
                    <i className="fa-solid fa-pause" aria-hidden="true" /> Start Break
                  </button>
                </div>
                <button
                  type="button"
                  className="btn btn-danger my-att-primary-btn"
                  onClick={() => {
                    if (!window.confirm('Clock out now?')) return
                    runAction(clockOut)
                  }}
                  disabled={acting}
                >
                  <i className="fa-solid fa-right-from-bracket" aria-hidden="true" /> Clock Out
                </button>
              </div>
            </>
          )}

          {today?.isClockedOut && (
            <>
              <div className="my-att-status-bar">
                <span className="my-att-status-dot gray" />
                <span className="text-muted">Clocked Out</span>
              </div>
              <div className="my-att-summary">
                <div className="my-att-summary-grid">
                  <div>
                    <div className="my-att-summary-label">First In</div>
                    <div className="my-att-summary-value">{today.firstInTime ?? today.clockInTime ?? '—'}</div>
                  </div>
                  <div>
                    <div className="my-att-summary-label">Last Out</div>
                    <div className="my-att-summary-value">{today.clockOutTime ?? '—'}</div>
                  </div>
                </div>
                {today.sessionsCount > 0 && (
                  <div style={{ marginTop: 8, fontSize: 12, color: 'var(--gray-500)' }}>
                    {today.sessionsCount + 1} work sessions today
                  </div>
                )}
                <div className="my-att-total-hours">{today.hoursWorked ?? '0h 0m'}</div>
                <div style={{ fontSize: 12, color: 'var(--gray-400)', marginTop: 2 }}>
                  Net worked (away gaps + actual recorded breaks excluded)
                </div>
              </div>
              <div className="my-att-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ fontSize: 13 }}
                  onClick={() => runAction(clockIn)}
                  disabled={acting}
                >
                  <i className="fa-solid fa-fingerprint" aria-hidden="true" /> Clock In Again
                </button>
                <div style={{ fontSize: 12, color: 'var(--gray-400)', marginTop: 6 }}>
                  Away time will be auto-recorded
                </div>
              </div>
            </>
          )}

          {visibleBreaks.length > 0 && (
            <div className="my-att-today-log">
              <div className="my-att-today-log-title">Today&apos;s Log</div>
              {today.todayBreaks.map((b) => (
                <div key={b.id} className="my-att-break-item">
                  <div>
                    {b.breakType === 'away' ? (
                      <span className="my-att-away-label">
                        <i className="fa-solid fa-arrow-right-from-bracket" style={{ marginRight: 4, fontSize: 11 }} />
                        Away
                      </span>
                    ) : (
                      <span style={{ fontWeight: 500 }}>{breakLabel(b.breakType)}</span>
                    )}
                    <span className="my-att-break-time">
                      {b.breakStart} → {b.breakEnd ?? 'ongoing'}
                    </span>
                  </div>
                  <span className={`badge ${b.breakType === 'away' ? 'badge-gray' : 'badge-amber'}`}>
                    {b.durationMinutes ?? '—'}m
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="card mb-2">
            <div className="card-header">
              <div className="card-title">{formatMonthYear(month, year)} Summary</div>
              <form
                className="my-att-month-form"
                onSubmit={(e) => {
                  e.preventDefault()
                  loadPage()
                }}
              >
                <select
                  className="form-select"
                  value={month}
                  onChange={(e) => setMonth(Number(e.target.value))}
                >
                  {MONTHS.map((label, index) => (
                    <option key={label} value={index + 1}>{label}</option>
                  ))}
                </select>
                <select
                  className="form-select"
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                >
                  {Array.from({ length: 4 }, (_, i) => now.getFullYear() - i).map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
                <button type="submit" className="btn btn-outline btn-sm">Go</button>
              </form>
            </div>
            <div className="my-att-stats-grid">
              <div className="my-att-stat-box">
                <div className="my-att-stat-value success">{presentCount}</div>
                <div className="text-muted text-sm">Present</div>
              </div>
              <div className="my-att-stat-box">
                <div className="my-att-stat-value primary">{Number(totalHours).toFixed(1)}h</div>
                <div className="text-muted text-sm">Net Hours</div>
              </div>
              <div className="my-att-stat-box">
                <div className="my-att-stat-value warning">{absentLeave}</div>
                <div className="text-muted text-sm">Absent / Leave</div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-title" style={{ marginBottom: 14 }}>Attendance Log</div>
            <div className="att-log-table-wrap">
              <table className="table att-log-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>First In</th>
                    <th>Last Out</th>
                    <th>Sessions</th>
                    <th>Net Hours</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {monthLog.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="empty-state">No records this month.</td>
                    </tr>
                  ) : (
                    monthLog.map((row) => {
                      const dateParts = formatLogDate(row.date)
                      return (
                        <tr key={`${row.id}-${row.date}`}>
                          <td>
                            <strong>{dateParts.main}</strong>
                            {dateParts.sub && (
                              <>
                                <br />
                                <span className="text-muted text-sm">{dateParts.sub}</span>
                              </>
                            )}
                          </td>
                          <td className="mono-cell">{row.firstIn ?? row.clockIn ?? '—'}</td>
                          <td className="mono-cell">
                            {row.isActiveSession ? (
                              <span className="text-success text-sm">Active</span>
                            ) : (
                              row.clockOut ?? '—'
                            )}
                          </td>
                          <td>
                            {row.sessionsCount > 0 ? (
                              <span className="badge badge-blue">{row.sessionsCount + 1} sessions</span>
                            ) : (
                              <span className="text-muted text-sm">1</span>
                            )}
                          </td>
                          <td>
                            {row.isActiveSession ? (
                              <strong className="text-success">
                                <LiveNetHours
                                  completedSeconds={row.completedSeconds}
                                  sessionStartAt={row.sessionStartAt}
                                  manualBreakSeconds={row.manualBreakSeconds}
                                  fallback={row.hours ?? '0h 0m'}
                                />
                              </strong>
                            ) : (
                              <strong style={{ color: 'var(--primary)' }}>{row.hours ?? '—'}</strong>
                            )}
                          </td>
                          <td><StatusBadge status={row.status} /></td>
                          <td>
                            {row.id > 0 && row.clockIn && (
                              <button
                                type="button"
                                className="btn btn-outline btn-xs my-att-detail-btn"
                                onClick={() => setDetailId(row.id)}
                              >
                                <i className="fa-solid fa-list" aria-hidden="true" /> Details
                              </button>
                            )}
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <MyAttendanceDayDetailModal
        attendanceId={detailId}
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
      />
    </>
  )
}
