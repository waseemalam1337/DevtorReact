import { useCallback, useEffect, useState } from 'react'
import StatusBadge from '../components/StatusBadge'
import AttendanceDetailModal from '../components/AttendanceDetailModal'
import AttendanceEditModal from '../components/AttendanceEditModal'
import ForceClockOutModal from '../components/ForceClockOutModal'
import { fetchAttendanceCalendar } from '../services/attendanceApi'
import {
  getDayAttendanceId,
  normalizeCalendarDay,
  resolveDayActions,
} from '../utils/normalizeAttendanceDetail'
import { formatWeekdayDate, formatMonthYear } from '../utils/formatters'
import '../styles/attendance-calendar.css'
import '../styles/dashboard.css'

const MONTHS = Array.from({ length: 12 }, (_, i) => ({
  value: i + 1,
  label: new Date(2000, i, 1).toLocaleDateString('en-GB', { month: 'long' }),
}))

const LEGEND_ITEMS = [
  { bg: '#dcfce7', color: '#15803d', label: 'Present' },
  { bg: '#fee2e2', color: '#dc2626', label: 'Absent' },
  { bg: '#dbeafe', color: '#1d4ed8', label: 'On Leave' },
  { bg: '#fff7ed', color: '#c2410c', label: 'Tardy' },
  { bg: '#dbeafe', color: '#1e40af', label: 'Leave Early' },
  { bg: '#fef9c3', color: '#a16207', label: 'Half Day' },
  { bg: 'var(--gray-100)', color: 'var(--gray-500)', label: 'Weekend' },
]

function AttendanceLegend() {
  return (
    <div className="attendance-legend">
      {LEGEND_ITEMS.map((item) => (
        <span key={item.label} className="attendance-legend-item">
          <span
            className="attendance-legend-swatch"
            style={{ background: item.bg }}
            aria-hidden="true"
          />
          <span className="attendance-legend-label" style={{ color: item.color }}>
            {item.label}
          </span>
        </span>
      ))}
    </div>
  )
}

function handleAction(event, callback, day) {
  event.stopPropagation()
  callback(day)
}

function CalendarGrid({ days, onView, onEdit, onForceOut, onAdd }) {
  return (
    <>
      <div className="cal-grid" style={{ marginBottom: 4 }}>
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
          <div key={day} className="cal-hdr">{day}</div>
        ))}
      </div>
      <div className="cal-grid">
        {days.map((day, index) => {
          if (day.isEmpty) {
            return <div key={`empty-${index}`} className="cal-cell empty" />
          }

          const hasActions = day.showViewButton || day.showEditButton
            || day.showForceOutButton || day.showAddButton

          const cellClass = [
            'cal-cell',
            day.isToday ? 'today' : '',
            day.isWeekend ? 'weekend' : '',
            day.status ?? '',
            day.isLate ? 'late' : '',
            hasActions ? 'has-actions' : '',
          ].filter(Boolean).join(' ')

          return (
            <div key={day.date} className={cellClass}>
              <div className={`cal-dn${day.isToday ? ' is-today' : ''}`}>
                {day.day}
                {day.isToday && <span className="cal-today-badge">Today</span>}
              </div>
              {day.label && day.status !== 'present' && (
                <span className={`cal-badge ${day.status ?? 'weekend'}`}>{day.label}</span>
              )}
              {day.status === 'present' && (
                <>
                  <span className="cal-badge present">Present</span>
                  {day.isLate && <span className="cal-badge late">Tardy</span>}
                  {day.isLeaveEarly && <span className="cal-badge leave_early">Leave Early</span>}
                </>
              )}
              {day.timeRange && (
                <div className="cal-time">
                  {day.isActiveSession ? (
                    <>
                      {day.clockIn} → <span className="cal-active">Active</span>
                    </>
                  ) : (
                    day.timeRange
                  )}
                </div>
              )}
              {day.hours && <div className="cal-hrs">{day.hours}</div>}

              {(day.showViewButton || day.showEditButton || day.showForceOutButton || day.showAddButton) && (
                <div className="cal-actions">
                  {day.showViewButton && (
                    <button
                      type="button"
                      className="btn btn-outline btn-xs"
                      title="View Details"
                      onClick={(e) => handleAction(e, onView, day)}
                    >
                      <i className="fa-solid fa-list-ul" aria-hidden="true" />
                    </button>
                  )}
                  {day.showEditButton && (
                    <button
                      type="button"
                      className="btn btn-primary btn-xs"
                      title="Edit"
                      onClick={(e) => handleAction(e, onEdit, day)}
                    >
                      <i className="fa-solid fa-pen" aria-hidden="true" />
                    </button>
                  )}
                  {day.showForceOutButton && (
                    <button
                      type="button"
                      className="btn btn-warning btn-xs"
                      title="Force Clock-Out"
                      onClick={(e) => handleAction(e, onForceOut, day)}
                    >
                      <i className="fa-solid fa-right-from-bracket" aria-hidden="true" />
                    </button>
                  )}
                  {day.showAddButton && (
                    <button
                      type="button"
                      className="btn btn-outline btn-xs cal-add-btn"
                      title="Add Attendance"
                      onClick={(e) => handleAction(e, onAdd, day)}
                    >
                      <i className="fa-solid fa-plus" aria-hidden="true" /> Add
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}

export default function AttendanceCalendarPage({ user }) {
  const now = new Date()
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [year, setYear] = useState(now.getFullYear())
  const [employeeId, setEmployeeId] = useState(user.role === 'employee' ? user.userId : '')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [detailId, setDetailId] = useState(null)
  const [editDay, setEditDay] = useState(null)
  const [forceDay, setForceDay] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)

  const refreshCalendar = useCallback(() => {
    setRefreshKey((k) => k + 1)
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const emp = params.get('emp')
    const urlMonth = params.get('month')
    const urlYear = params.get('year')
    if (emp && user.role !== 'employee') setEmployeeId(Number(emp))
    if (urlMonth) setMonth(Number(urlMonth))
    if (urlYear) setYear(Number(urlYear))
  }, [user.role])

  useEffect(() => {
    let cancelled = false

    async function loadCalendar() {
      setLoading(true)
      setError('')

      try {
        const response = await fetchAttendanceCalendar({
          month,
          year,
          employeeId: employeeId || undefined,
        })
        if (!cancelled) {
          setData(response)
          if (!employeeId && response.selectedEmployee?.id) {
            setEmployeeId(response.selectedEmployee.id)
          }
        }
      } catch (err) {
        if (!cancelled) setError(err.message || 'Failed to load attendance calendar.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadCalendar()
    return () => {
      cancelled = true
    }
  }, [month, year, employeeId, user.userId, refreshKey])

  function handleFilterSubmit(event) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    setMonth(Number(formData.get('month')))
    setYear(Number(formData.get('year')))
    if (user.role !== 'employee') {
      setEmployeeId(Number(formData.get('employeeId')) || '')
    }
  }

  const years = Array.from({ length: 4 }, (_, i) => now.getFullYear() - i)
  const isEmployee = user.role === 'employee'
  const canEditAttendance = !isEmployee

  function openView(day) {
    const resolved = resolveDayActions(day, user.role)
    const id = getDayAttendanceId(resolved)
    if (!id) return
    setEditDay(null)
    setForceDay(null)
    setDetailId(id)
  }

  function openEdit(day) {
    const resolved = resolveDayActions(day, user.role)
    if (!resolved.showEditButton && !resolved.showAddButton) return
    setDetailId(null)
    setForceDay(null)
    setEditDay(resolved)
  }

  function openForceOut(day) {
    const resolved = resolveDayActions(day, user.role)
    if (!resolved.showForceOutButton) return
    setDetailId(null)
    setEditDay(null)
    setForceDay(resolved)
  }
  const employeeName = data?.selectedEmployee?.name

  if (loading && !data) {
    return <div className="empty-state" style={{ padding: 48 }}>Loading attendance...</div>
  }

  if (error && !data) {
    return <div className="error-banner">{error}</div>
  }

  return (
    <>
      <div className="attendance-toolbar">
        <form className="attendance-toolbar-form" onSubmit={handleFilterSubmit}>
          {isEmployee ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <i className="fa-solid fa-user" style={{ color: 'var(--primary)' }} aria-hidden="true" />
              <strong style={{ fontSize: 14 }}>{data?.selectedEmployee?.name ?? user.name}</strong>
              {data?.selectedEmployee?.employeeId && (
                <span className="text-muted text-sm">{data.selectedEmployee.employeeId}</span>
              )}
            </div>
          ) : (
            <div className="attendance-employee-select" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <i className="fa-solid fa-user" style={{ color: 'var(--primary)' }} aria-hidden="true" />
              <select
                name="employeeId"
                className="form-select"
                value={employeeId}
                onChange={(e) => setEmployeeId(Number(e.target.value))}
              >
                <option value="">— Select Employee —</option>
                {(data?.employees ?? []).map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name}
                    {emp.employeeId ? ` (${emp.employeeId})` : ''}
                    {emp.designation ? ` · ${emp.designation}` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <select name="month" className="form-select" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {MONTHS.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>

          <select name="year" className="form-select" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>

          <button type="submit" className="btn btn-primary">
            <i className="fa-solid fa-filter" aria-hidden="true" /> Load
          </button>
        </form>
      </div>

      {data?.selectedEmployee && (
        <>
          <div className="attendance-stats-row">
            <div className="attendance-stat-pill present">
              <i className="fa-solid fa-circle-check" aria-hidden="true" /> {data.stats.present} Present
            </div>
            <div className="attendance-stat-pill absent">
              <i className="fa-solid fa-circle-xmark" aria-hidden="true" /> {data.stats.absent} Absent
            </div>
            <div className="attendance-stat-pill leave">
              <i className="fa-solid fa-calendar-days" aria-hidden="true" /> {data.stats.leave} Leave
            </div>
            {data.stats.halfDay > 0 && (
              <div className="attendance-stat-pill half">
                <i className="fa-solid fa-circle-half-stroke" aria-hidden="true" /> {data.stats.halfDay} Half Day
              </div>
            )}
            {data.stats.late > 0 && (
              <div className="attendance-stat-pill late">
                <i className="fa-solid fa-clock" aria-hidden="true" /> {data.stats.late} Tardy
              </div>
            )}
            {data.stats.totalHours > 0 && (
              <div className="attendance-stat-pill hours">
                <i className="fa-solid fa-hourglass-half" aria-hidden="true" /> {data.stats.totalHours}h Total
              </div>
            )}
          </div>

          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-header" style={{ borderBottom: 'none', marginBottom: 12, paddingBottom: 0 }}>
              <div>
                <div className="card-title">
                  {data.selectedEmployee.name} — {formatMonthYear(data.month, data.year)}
                </div>
                {data.selectedEmployee.employeeId && (
                  <div className="card-subtitle">{data.selectedEmployee.employeeId}</div>
                )}
              </div>
            </div>
            <CalendarGrid
              days={data.days}
              onView={openView}
              onEdit={openEdit}
              onForceOut={openForceOut}
              onAdd={openEdit}
            />
            <AttendanceLegend />
          </div>

          {!isEmployee && (
            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Attendance Records</div>
                  <div className="card-subtitle">All entries for {formatMonthYear(data.month, data.year)}</div>
                </div>
              </div>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Date</th>
                      <th>In</th>
                      <th>Out</th>
                      <th>Hours</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.records.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="empty-state">No records for this month.</td>
                      </tr>
                    ) : (
                      data.records.map((row) => (
                        <tr key={row.id}>
                          <td>
                            <strong>{row.employeeName}</strong>
                            {row.designation && (
                              <>
                                <br />
                                <span className="text-muted text-sm">{row.designation}</span>
                              </>
                            )}
                          </td>
                          <td>{formatWeekdayDate(row.date)}</td>
                          <td>{row.clockIn ?? '—'}</td>
                          <td>{row.clockOut ?? '—'}</td>
                          <td>{row.hours ?? '—'}</td>
                          <td><StatusBadge status={row.status} /></td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      <AttendanceDetailModal
        attendanceId={detailId}
        open={Number.isFinite(detailId) && detailId > 0}
        onClose={() => setDetailId(null)}
        onSaved={refreshCalendar}
        canEdit={canEditAttendance}
      />
      <AttendanceEditModal
        open={editDay != null}
        day={editDay}
        onClose={() => setEditDay(null)}
        onSaved={refreshCalendar}
        onAddMissingPunch={(day) => {
          setEditDay(null)
          const id = getDayAttendanceId(day)
          if (id) setDetailId(id)
        }}
      />
      <ForceClockOutModal
        open={forceDay != null}
        day={forceDay}
        employeeName={employeeName}
        onClose={() => setForceDay(null)}
        onSaved={refreshCalendar}
      />
    </>
  )
}
