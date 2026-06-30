import { useCallback, useEffect, useState } from 'react'
import Toast from '../components/Toast'
import OverviewQuickEditModal from '../components/OverviewQuickEditModal'
import ForceClockOutModal from '../components/ForceClockOutModal'
import { fetchAttendanceOverview, recalcAttendanceViolations } from '../services/attendanceApi'
import '../styles/attendance-overview.css'
import '../styles/attendance-calendar.css'
import '../styles/dashboard.css'

const MONTHS = Array.from({ length: 12 }, (_, i) => ({
  value: i + 1,
  label: new Date(2000, i, 1).toLocaleDateString('en-GB', { month: 'long' }),
}))

const LEGEND_ITEMS = [
  { className: 'present', label: 'P', text: 'Present' },
  { className: 'absent', label: 'A', text: 'Absent' },
  { className: 'holiday', label: 'PH', text: 'Public Holiday' },
  { className: 'tardy', label: 'T', text: 'Tardy' },
  { className: 'leave-early', label: 'L', text: 'Leave Early' },
  { className: 'tardy-le', label: 'TL', text: 'Tardy+LE' },
  { className: 'half-day', label: 'H', text: 'Half Day' },
  { className: 'leave', label: 'LV', text: 'On Leave' },
]

function formatDateInput(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function shiftDate(dateStr, days) {
  const d = new Date(`${dateStr}T12:00:00`)
  d.setDate(d.getDate() + days)
  return formatDateInput(d)
}

function DailyStatusPill({ row }) {
  if (row.isActive) return <span className="ov-status-pill active">● Active</span>
  if (row.status === 'present') return <span className="ov-status-pill present">Present</span>
  if (row.status === 'absent') return <span className="ov-status-pill absent">Absent</span>
  if (row.status === 'weekend') return <span className="ov-status-pill weekend">Weekend</span>
  if (row.status === 'holiday') {
    return (
      <span className="ov-status-pill holiday" title={row.holiday?.name ?? row.holiday?.Name}>
        🏖 Holiday
      </span>
    )
  }
  if (row.status === 'on_leave') return <span className="ov-status-pill leave">On Leave</span>
  if (row.status === 'half_day') return <span className="ov-status-pill half-day">Half Day</span>
  return <span className="text-muted text-sm">—</span>
}

export default function AttendanceOverviewPage({ user, onNavigate }) {
  const now = new Date()
  const [view, setView] = useState('daily')
  const [date, setDate] = useState(formatDateInput(now))
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [year, setYear] = useState(now.getFullYear())
  const [departmentId, setDepartmentId] = useState('')
  const [search, setSearch] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [editRow, setEditRow] = useState(null)
  const [editMode, setEditMode] = useState('edit')
  const [forceRow, setForceRow] = useState(null)
  const [recalcing, setRecalcing] = useState(false)

  const loadOverview = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchAttendanceOverview({
        view,
        date: view === 'daily' ? date : undefined,
        month: view === 'monthly' ? month : undefined,
        year: view === 'monthly' ? year : undefined,
        departmentId: departmentId || undefined,
        search: search.trim() || undefined,
      })
      setData(result)
    } catch (err) {
      setError(err.message || 'Failed to load attendance overview.')
    } finally {
      setLoading(false)
    }
  }, [view, date, month, year, departmentId, search])

  useEffect(() => {
    loadOverview()
  }, [loadOverview])

  function handleFilterSubmit(event) {
    event.preventDefault()
    loadOverview()
  }

  function clearFilters() {
    setDepartmentId('')
    setSearch('')
  }

  async function handleRecalcViolations() {
    if (!window.confirm('Recalculate violations for all employees on this date/period? This may take a moment.')) {
      return
    }
    setRecalcing(true)
    try {
      const result = await recalcAttendanceViolations({
        view,
        date: view === 'daily' ? date : undefined,
        month: view === 'monthly' ? month : undefined,
        year: view === 'monthly' ? year : undefined,
      })
      setToast({ message: result.message, type: 'success' })
      await loadOverview()
    } catch (err) {
      setToast({ message: err.message || 'Recalculation failed.', type: 'error' })
    } finally {
      setRecalcing(false)
    }
  }

  function openCalendar(employeeId) {
    const m = view === 'daily' ? new Date(`${date}T12:00:00`).getMonth() + 1 : month
    const y = view === 'daily' ? new Date(`${date}T12:00:00`).getFullYear() : year
    const path = `/attendance?emp=${employeeId}&month=${m}&year=${y}`
    window.history.pushState({ pageId: 'attendance_calendar' }, '', path)
    onNavigate?.('attendance_calendar')
  }

  const years = Array.from({ length: 4 }, (_, i) => now.getFullYear() - i)
  const todayStr = formatDateInput(now)
  const stats = data?.stats

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="ov-header">
        <div>
          <h2 className="ov-title">Attendance Overview</h2>
          <p className="text-muted text-sm">View and manage attendance for all employees</p>
        </div>
        <div className="ov-header-actions">
          <button
            type="button"
            className={`btn ${view === 'daily' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setView('daily')}
          >
            <i className="fa-solid fa-calendar-day" aria-hidden="true" /> Daily
          </button>
          <button
            type="button"
            className={`btn ${view === 'monthly' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setView('monthly')}
          >
            <i className="fa-solid fa-calendar-week" aria-hidden="true" /> Monthly
          </button>
          {data?.canEdit && (
            <button
              type="button"
              className="btn btn-outline ov-recalc-btn"
              onClick={handleRecalcViolations}
              disabled={recalcing}
            >
              <i className="fa-solid fa-rotate" aria-hidden="true" />
              {recalcing ? 'Recalculating...' : 'Recalc Violations'}
            </button>
          )}
        </div>
      </div>

      <div className="card ov-filters-card">
        <form className="ov-filters-form" onSubmit={handleFilterSubmit}>
          {view === 'daily' ? (
            <>
              <label className="ov-filter-label">
                Date
                <input type="date" className="form-control ov-date-input" value={date} onChange={(e) => setDate(e.target.value)} />
              </label>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setDate(shiftDate(date, -1))}>‹ Prev</button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setDate(todayStr)}>Today</button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setDate(shiftDate(date, 1))}>Next ›</button>
            </>
          ) : (
            <>
              <select className="form-select" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
                {MONTHS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
              <select className="form-select" value={year} onChange={(e) => setYear(Number(e.target.value))}>
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </>
          )}

          <select className="form-select" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
            <option value="">All Departments</option>
            {(data?.departments ?? []).map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>

          <input
            type="text"
            className="form-control ov-search-input"
            placeholder="Search employee..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <button type="submit" className="btn btn-primary">
            <i className="fa-solid fa-filter" aria-hidden="true" /> Filter
          </button>
          {(search || departmentId) && (
            <button type="button" className="btn btn-outline" onClick={clearFilters}>Clear</button>
          )}
        </form>
      </div>

      {loading && !data && <div className="empty-state" style={{ padding: 48 }}>Loading overview...</div>}
      {error && !data && <div className="error-banner">{error}</div>}

      {data && (
        <>
          <div className="ov-stats">
            <div className="ov-stat present">
              <i className="fa-solid fa-circle-check" aria-hidden="true" />
              {stats.present} {view === 'monthly' ? 'Present Days' : 'Present'}
            </div>
            <div className="ov-stat absent">
              <i className="fa-solid fa-circle-xmark" aria-hidden="true" />
              {stats.absent} {view === 'monthly' ? 'Absent Days' : 'Absent'}
            </div>
            {stats.late > 0 && (
              <div className="ov-stat tardy">
                <i className="fa-solid fa-clock" aria-hidden="true" /> {stats.late} Tardy
              </div>
            )}
            {stats.leaveEarly > 0 && (
              <div className="ov-stat leave-early">
                <i className="fa-solid fa-person-walking-arrow-right" aria-hidden="true" /> {stats.leaveEarly} Leave Early
              </div>
            )}
            {view === 'daily' && stats.activeNow > 0 && (
              <div className="ov-stat active">
                <i className="fa-solid fa-circle" style={{ fontSize: 8 }} aria-hidden="true" /> {stats.activeNow} Active Now
              </div>
            )}
            <div className="ov-stats-meta">
              {view === 'daily' ? data.dateLabel : data.monthLabel}
              {view === 'daily' && data.policy && (
                <>
                  {' '}· Grace: {data.policy.tardyGraceMinutes ?? data.policy.TardyGraceMinutes}min
                  {' '}· LE Threshold: {data.policy.leaveEarlyMinutes ?? data.policy.LeaveEarlyMinutes}min
                </>
              )}
            </div>
          </div>

          {view === 'daily' ? (
            <div className="card ov-table-card">
              <table className="table ov-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Shift</th>
                    <th>Clock In</th>
                    <th>Clock Out</th>
                    <th>Hours</th>
                    <th>Status</th>
                    <th>Violations</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.dailyRows.length === 0 ? (
                    <tr><td colSpan={9} className="empty-state">No employees found.</td></tr>
                  ) : (
                    data.dailyRows.map((row) => (
                      <tr key={row.employee.id}>
                        <td>
                          <div className="ov-emp-name">{row.employee.name}</div>
                          <div className="ov-emp-code">{row.employee.employeeCode}</div>
                        </td>
                        <td className="text-muted">{row.employee.departmentName ?? '—'}</td>
                        <td>
                          {row.shift ? (
                            <>
                              <div className={row.shift.isOverride ? 'ov-shift-name override' : 'ov-shift-name'}>
                                {row.shift.name}
                                {row.shift.isOverride && <span className="ov-custom-badge">Custom</span>}
                              </div>
                              <div className="ov-shift-time">{row.shift.start} – {row.shift.end}</div>
                            </>
                          ) : (
                            <span className="text-muted">No shift</span>
                          )}
                        </td>
                        <td className="mono-cell">
                          {row.clockIn ? (
                            <>
                              <span className={row.isLate ? 'ov-time late' : 'ov-time on-time'}>{row.clockIn}</span>
                              {row.isLate && <div className="ov-violation-sub">+{row.lateMinutes}min late</div>}
                            </>
                          ) : <span className="text-muted">—</span>}
                        </td>
                        <td className="mono-cell">
                          {row.clockOut ? (
                            <>
                              <span className={row.isLeaveEarly ? 'ov-time early' : ''}>{row.clockOut}</span>
                              {row.isLeaveEarly && <div className="ov-violation-sub warning">-{row.leaveEarlyMinutes}min early</div>}
                            </>
                          ) : row.isActive ? (
                            <span className="text-success" style={{ fontWeight: 600 }}>Active ●</span>
                          ) : <span className="text-muted">—</span>}
                        </td>
                        <td className="mono-cell ov-hours">{row.hours ?? '—'}</td>
                        <td><DailyStatusPill row={row} /></td>
                        <td>
                          {row.isLate && (
                            <div><span className="ov-status-pill tardy"><i className="fa-solid fa-clock" /> Tardy {row.lateMinutes}m</span></div>
                          )}
                          {row.isLeaveEarly && (
                            <div><span className="ov-status-pill leave-early"><i className="fa-solid fa-person-walking-arrow-right" /> LE {row.leaveEarlyMinutes}m</span></div>
                          )}
                          {!row.isLate && !row.isLeaveEarly && row.status === 'present' && (
                            <span className="text-muted text-sm">None</span>
                          )}
                        </td>
                        <td>
                          <div className="ov-actions">
                            <button type="button" className="ov-action-btn" title="View Calendar" onClick={() => openCalendar(row.employee.id)}>
                              <i className="fa-solid fa-calendar" aria-hidden="true" />
                            </button>
                            {row.canEdit && (
                              <button
                                type="button"
                                className="ov-action-btn"
                                title="Quick Edit"
                                onClick={() => { setEditMode('edit'); setEditRow(row) }}
                              >
                                <i className="fa-solid fa-pen" aria-hidden="true" />
                              </button>
                            )}
                            {row.canAdd && (
                              <button
                                type="button"
                                className="ov-action-btn"
                                title="Add Attendance"
                                onClick={() => { setEditMode('add'); setEditRow(row) }}
                              >
                                <i className="fa-solid fa-plus" aria-hidden="true" />
                              </button>
                            )}
                            {row.canForceOut && (
                              <button
                                type="button"
                                className="ov-action-btn warning"
                                title="Force Clock-Out"
                                onClick={() => setForceRow(row)}
                              >
                                <i className="fa-solid fa-right-from-bracket" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <>
              <div className="card ov-table-card ov-monthly-wrap">
                <table className="table ov-table ov-monthly-table">
                  <thead>
                    <tr>
                      <th className="ov-sticky-col">Employee</th>
                      <th>Dept</th>
                      <th className="center">P</th>
                      <th className="center">A</th>
                      <th className="center tardy-col">T</th>
                      <th className="center le-col">LE</th>
                      <th className="center">Hours</th>
                      {data.workdays.map((d) => {
                        const ds = `${data.year}-${String(data.month).padStart(2, '0')}-${String(d).padStart(2, '0')}`
                        const isToday = ds === todayStr
                        return (
                          <th key={d} className={`ov-day-col center${isToday ? ' today' : ''}`}>{d}</th>
                        )
                      })}
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.monthlyRows.map((row) => (
                      <tr key={row.employee.id} className={`ov-row-${row.rowHighlight}`}>
                        <td className={`ov-sticky-col ov-row-${row.rowHighlight}`}>
                          <div className="ov-emp-name">{row.employee.name}</div>
                          <div className="ov-emp-code">{row.employee.employeeCode}</div>
                        </td>
                        <td className="text-muted text-sm">{row.employee.departmentName ?? '—'}</td>
                        <td className="center text-success" style={{ fontWeight: 600 }}>{row.present}</td>
                        <td className="center text-danger" style={{ fontWeight: 600 }}>{row.absent}</td>
                        <td className={`center ov-viol-count${row.tardyViolations >= 6 ? ' danger' : row.tardyViolations >= 3 ? ' warning' : ''}`}>
                          {row.tardyViolations || '-'}
                        </td>
                        <td className={`center ov-viol-count${row.leaveEarlyViolations >= 6 ? ' danger' : row.leaveEarlyViolations >= 3 ? ' warning' : ''}`}>
                          {row.leaveEarlyViolations || '-'}
                        </td>
                        <td className="center mono-cell ov-hours">{row.hours}h</td>
                        {row.days.map((cell) => (
                          <td key={`${row.employee.id}-${cell.day}`} className="center ov-day-cell">
                            <span className={`ov-day-badge ${cell.cellClass}`} title={cell.title}>{cell.label}</span>
                          </td>
                        ))}
                        <td>
                          <button type="button" className="ov-action-btn ov-calendar-link" onClick={() => openCalendar(row.employee.id)}>
                            <i className="fa-solid fa-calendar-days" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="ov-legend">
                <strong>Legend:</strong>
                {LEGEND_ITEMS.map((item) => (
                  <span key={item.label} className="ov-legend-item">
                    <span className={`ov-day-badge ${item.className}`}>{item.label}</span>
                    {item.text}
                  </span>
                ))}
                <span className="ov-legend-warnings">
                  <span className="ov-warn-yellow">⚠ Yellow row = 3+ violations</span>
                  <span className="ov-warn-red">⚠ Red row = 6+ violations</span>
                </span>
              </div>
            </>
          )}
        </>
      )}

      <OverviewQuickEditModal
        open={Boolean(editRow)}
        mode={editMode}
        row={editRow}
        date={date}
        onClose={() => setEditRow(null)}
        onSaved={loadOverview}
      />

      <ForceClockOutModal
        open={Boolean(forceRow)}
        day={forceRow ? { date, attendanceId: forceRow.attendanceId } : null}
        employeeName={forceRow?.employee?.name}
        onClose={() => setForceRow(null)}
        onSaved={loadOverview}
      />
    </>
  )
}
