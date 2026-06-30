import { useCallback, useEffect, useMemo, useState } from 'react'
import Toast from '../components/Toast'
import {
  deleteShiftOverride,
  fetchShiftSchedulePage,
  saveShiftOverride,
} from '../services/shiftScheduleApi'
import { getInitials } from '../utils/roles'
import { canViewPage } from '../utils/permissions'
import '../styles/shift-schedule-page.css'
import '../styles/dashboard.css'
import '../styles/company-settings-page.css'

const DAY_NAMES = {
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
  7: 'Sunday',
}

const ALL_DAYS = [1, 2, 3, 4, 5, 6, 7]

function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

function currentMonthStr() {
  return new Date().toISOString().slice(0, 7)
}

function getEmpFromQuery() {
  const raw = new URLSearchParams(window.location.search).get('emp')
  const id = Number(raw)
  return Number.isFinite(id) && id > 0 ? id : null
}

function syncEmpQuery(employeeId) {
  const url = new URL(window.location.href)
  if (employeeId) url.searchParams.set('emp', String(employeeId))
  else url.searchParams.delete('emp')
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}`)
}

function formatTimeShort(value) {
  if (!value) return ''
  if (value.length >= 5) return value.slice(0, 5)
  return value
}

function formatDisplayDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function formatMonthLabel(value) {
  if (!value) return ''
  const date = new Date(`${value}-01`)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
}

function overrideTypeBadge(type) {
  if (type === 'date') return 'badge-blue'
  if (type === 'weekday') return 'badge-teal'
  return 'badge-amber'
}

function formatOverrideWhen(ov) {
  if (ov.overrideType === 'date') {
    return formatDisplayDate(ov.overrideDate)
  }
  if (ov.overrideType === 'weekday') {
    const day = DAY_NAMES[ov.weekday] ?? ''
    const scope = ov.overrideMonth
      ? ` (${formatMonthLabel(ov.overrideMonth)})`
      : ' (every week)'
    return `${day}${scope}`
  }
  return ov.overrideMonth ? formatMonthLabel(ov.overrideMonth) : '—'
}

function emptyMonthDays() {
  return Object.fromEntries(ALL_DAYS.map((d) => [d, { shiftId: '', customStart: '', customEnd: '' }]))
}

function ShiftSelect({ shifts, value, onChange, includeDefault, disabled }) {
  return (
    <select className="form-select" value={value} onChange={onChange} disabled={disabled}>
      {includeDefault && <option value="">— Use default —</option>}
      {!includeDefault && <option value="">— Rest / Day Off —</option>}
      {includeDefault && <option value="rest">— Rest Day —</option>}
      {shifts.map((s) => (
        <option key={s.id} value={String(s.id)}>
          {s.name} ({formatTimeShort(s.startTime)}–{formatTimeShort(s.endTime)})
        </option>
      ))}
    </select>
  )
}

function parseShiftValue(raw) {
  if (raw === '' || raw === undefined || raw === null) return null
  if (raw === 'rest') return null
  const id = Number(raw)
  return Number.isFinite(id) && id > 0 ? id : null
}

export default function ShiftSchedulePage({ user }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)
  const [activeTab, setActiveTab] = useState('date')
  const [saving, setSaving] = useState(false)
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(getEmpFromQuery)

  const [dateForm, setDateForm] = useState({
    overrideDate: todayStr(),
    shiftId: '',
    customStart: '',
    customEnd: '',
    notes: '',
  })

  const [weekdayForm, setWeekdayForm] = useState({
    weekday: 1,
    monthScope: '',
    shiftId: '',
    customStart: '',
    customEnd: '',
    notes: '',
  })

  const [monthForm, setMonthForm] = useState({
    overrideMonth: currentMonthStr(),
    notes: '',
    days: emptyMonthDays(),
  })

  const canAccess = canViewPage(user, 'shift_schedule')

  const load = useCallback(async (employeeId) => {
    setLoading(true)
    setError(null)
    try {
      const page = await fetchShiftSchedulePage(employeeId ?? undefined)
      setData(page)

      if (employeeId && page?.employees?.some((e) => e.id === employeeId)) {
        setSelectedEmployeeId(employeeId)
      } else if (page?.selectedEmployee?.id) {
        setSelectedEmployeeId(page.selectedEmployee.id)
        syncEmpQuery(page.selectedEmployee.id)
      } else if (page?.employees?.length) {
        setSelectedEmployeeId(page.employees[0].id)
        syncEmpQuery(page.employees[0].id)
      } else {
        setSelectedEmployeeId(null)
        syncEmpQuery(null)
      }
    } catch (err) {
      setError(err.message || 'Failed to load shift schedule.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!canAccess) {
      setLoading(false)
      return
    }
    load(selectedEmployeeId)
  }, [canAccess, load, selectedEmployeeId])

  function selectEmployee(id) {
    setSelectedEmployeeId(id)
    syncEmpQuery(id)
  }

  async function handleSaveDate(e) {
    e.preventDefault()
    if (!selectedEmployeeId || !data?.canSchedule) return

    setSaving(true)
    try {
      const res = await saveShiftOverride({
        userId: selectedEmployeeId,
        overrideType: 'date',
        overrideDate: dateForm.overrideDate,
        shiftId: parseShiftValue(dateForm.shiftId),
        customStart: dateForm.customStart || null,
        customEnd: dateForm.customEnd || null,
        notes: dateForm.notes || null,
      })
      setToast({ message: res.message, type: 'success' })
      await load(selectedEmployeeId)
    } catch (err) {
      setToast({ message: err.message || 'Failed to save override.', type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveWeekday(e) {
    e.preventDefault()
    if (!selectedEmployeeId || !data?.canSchedule) return

    setSaving(true)
    try {
      const res = await saveShiftOverride({
        userId: selectedEmployeeId,
        overrideType: 'weekday',
        weekday: Number(weekdayForm.weekday),
        monthScope: weekdayForm.monthScope || null,
        shiftId: parseShiftValue(weekdayForm.shiftId),
        customStart: weekdayForm.customStart || null,
        customEnd: weekdayForm.customEnd || null,
        notes: weekdayForm.notes || null,
      })
      setToast({ message: res.message, type: 'success' })
      await load(selectedEmployeeId)
    } catch (err) {
      setToast({ message: err.message || 'Failed to save override.', type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveMonth(e) {
    e.preventDefault()
    if (!selectedEmployeeId || !data?.canSchedule) return

    const monthlyPattern = ALL_DAYS
      .filter((d) => monthForm.days[d].shiftId !== '')
      .map((d) => ({
        weekday: d,
        shiftId: monthForm.days[d].shiftId === 'rest' ? null : parseShiftValue(monthForm.days[d].shiftId),
        customStart: monthForm.days[d].customStart || null,
        customEnd: monthForm.days[d].customEnd || null,
      }))

    setSaving(true)
    try {
      const res = await saveShiftOverride({
        userId: selectedEmployeeId,
        overrideType: 'month',
        overrideMonth: monthForm.overrideMonth,
        notes: monthForm.notes || null,
        monthlyPattern,
      })
      setToast({ message: res.message, type: 'success' })
      await load(selectedEmployeeId)
    } catch (err) {
      setToast({ message: err.message || 'Failed to save monthly pattern.', type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteOverride(id) {
    if (!selectedEmployeeId || !data?.canSchedule) return
    if (!window.confirm('Remove this override?')) return

    try {
      const res = await deleteShiftOverride(id, selectedEmployeeId)
      setToast({ message: res.message, type: 'warning' })
      await load(selectedEmployeeId)
    } catch (err) {
      setToast({ message: err.message || 'Failed to remove override.', type: 'error' })
    }
  }

  const shifts = data?.shifts ?? []
  const employees = data?.employees ?? []
  const selectedEmployee = data?.selectedEmployee
  const overrides = data?.overrides ?? []
  const canSchedule = data?.canSchedule ?? false

  const shiftOptionsForForms = useMemo(
    () => shifts,
    [shifts],
  )

  if (!canAccess) {
    return (
      <div className="card" style={{ padding: 24 }}>
        <p>You do not have permission to view shift scheduling.</p>
      </div>
    )
  }

  if (loading && !data) {
    return <div className="card" style={{ padding: 24 }}>Loading shift schedule...</div>
  }

  if (error && !data) {
    return <div className="card" style={{ padding: 24 }}><p>{error}</p></div>
  }

  return (
    <div className="shift-schedule-page company-settings-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="section-header">
        <div>
          <h2>Shift Scheduling</h2>
          <p className="text-muted text-sm mt-1">
            Set master shifts, date-specific overrides, or monthly patterns per employee
          </p>
        </div>
        <a href="/shifts" className="btn btn-outline">
          <i className="fa-solid fa-clock" /> Manage Master Shifts
        </a>
      </div>

      {data?.needsUpgrade && (
        <div className="upgrade-banner">
          <strong>Run upgrade_v2_4.sql first</strong> to enable custom shift scheduling.
        </div>
      )}

      <div className="layout-grid">
        <div className="card employee-list-card">
          <div className="employee-list-header">Employees</div>
          <div className="employee-list-body">
            {employees.map((emp) => (
              <button
                key={emp.id}
                type="button"
                className={`employee-list-item ${emp.id === selectedEmployeeId ? 'active' : ''}`}
                onClick={() => selectEmployee(emp.id)}
              >
                <div className="employee-avatar">{getInitials(emp.name)}</div>
                <div>
                  <div className="employee-list-name">{emp.name}</div>
                  <div className="employee-list-shift">{emp.shiftName || 'No shift assigned'}</div>
                </div>
              </button>
            ))}
            {!employees.length && (
              <div style={{ padding: 16, color: 'var(--gray-400)', fontSize: 13 }}>No employees found.</div>
            )}
          </div>
        </div>

        <div>
          {selectedEmployee ? (
            <>
              {shifts.length === 0 && (
                <div className="warning-banner">
                  <i className="fa-solid fa-triangle-exclamation" style={{ color: '#d97706', marginRight: 6 }} />
                  <strong>No active shifts found.</strong>{' '}
                  You need to <a href="/shifts" style={{ color: 'var(--primary)', fontWeight: 600 }}>create master shifts</a> before you can schedule them here.
                </div>
              )}

              <div className="card info-card">
                <div>
                  <div className="info-label">Employee</div>
                  <div style={{ fontWeight: 600 }}>
                    {selectedEmployee.name}{' '}
                    {selectedEmployee.employeeCode && (
                      <span style={{ fontSize: 12, color: 'var(--gray-400)' }}>{selectedEmployee.employeeCode}</span>
                    )}
                  </div>
                </div>
                <div className="info-divider" />
                <div>
                  <div className="info-label">Default Shift</div>
                  {selectedEmployee.shiftName ? (
                    <div style={{ fontWeight: 600, color: 'var(--primary)' }}>
                      {selectedEmployee.shiftName}{' '}
                      <span style={{ fontSize: 12, fontWeight: 400 }}>
                        {formatTimeShort(selectedEmployee.shiftStart)}–{formatTimeShort(selectedEmployee.shiftEnd)}
                      </span>
                    </div>
                  ) : (
                    <div style={{ color: 'var(--gray-400)' }}>
                      Not assigned — <a href="/shifts">Assign shift</a>
                    </div>
                  )}
                </div>
              </div>

              {!canSchedule && (
                <div className="warning-banner" style={{ marginBottom: 16 }}>
                  You can view schedules but do not have permission to modify them.
                </div>
              )}

              <div className="sched-tabs">
                {[
                  { id: 'date', label: 'Specific Date' },
                  { id: 'weekday', label: 'Day of Week' },
                  { id: 'month', label: 'Monthly Pattern' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className={`sched-tab ${activeTab === tab.id ? 'active' : ''}`}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className={`sched-panel ${activeTab === 'date' ? 'active' : ''}`}>
                <div className="card form-card">
                  <div className="form-card-title">Override shift for a specific date</div>
                  <form onSubmit={handleSaveDate}>
                    <div className="form-grid-3">
                      <div className="form-group">
                        <label className="form-label">Date <span className="req">*</span></label>
                        <input
                          type="date"
                          className="form-control"
                          value={dateForm.overrideDate}
                          onChange={(e) => setDateForm((prev) => ({ ...prev, overrideDate: e.target.value }))}
                          required
                          disabled={!canSchedule || data?.needsUpgrade}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Shift</label>
                        <ShiftSelect
                          shifts={shiftOptionsForForms}
                          value={dateForm.shiftId}
                          onChange={(e) => setDateForm((prev) => ({ ...prev, shiftId: e.target.value }))}
                          disabled={!canSchedule || data?.needsUpgrade}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Notes</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Optional reason"
                          value={dateForm.notes}
                          onChange={(e) => setDateForm((prev) => ({ ...prev, notes: e.target.value }))}
                          disabled={!canSchedule || data?.needsUpgrade}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Custom Start (optional)</label>
                        <input
                          type="time"
                          className="form-control"
                          value={dateForm.customStart}
                          onChange={(e) => setDateForm((prev) => ({ ...prev, customStart: e.target.value }))}
                          disabled={!canSchedule || data?.needsUpgrade}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Custom End (optional)</label>
                        <input
                          type="time"
                          className="form-control"
                          value={dateForm.customEnd}
                          onChange={(e) => setDateForm((prev) => ({ ...prev, customEnd: e.target.value }))}
                          disabled={!canSchedule || data?.needsUpgrade}
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={saving || !canSchedule || data?.needsUpgrade}
                    >
                      <i className="fa-solid fa-floppy-disk" /> Save Override
                    </button>
                  </form>
                </div>
              </div>

              <div className={`sched-panel ${activeTab === 'weekday' ? 'active' : ''}`}>
                <div className="card form-card">
                  <div className="form-card-title">Override shift for a recurring day of week</div>
                  <form onSubmit={handleSaveWeekday}>
                    <div className="form-grid-3">
                      <div className="form-group">
                        <label className="form-label">Day of Week <span className="req">*</span></label>
                        <select
                          className="form-select"
                          value={weekdayForm.weekday}
                          onChange={(e) => setWeekdayForm((prev) => ({ ...prev, weekday: Number(e.target.value) }))}
                          required
                          disabled={!canSchedule || data?.needsUpgrade}
                        >
                          {ALL_DAYS.map((d) => (
                            <option key={d} value={d}>{DAY_NAMES[d]}</option>
                          ))}
                        </select>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Apply to Month (blank = always)</label>
                        <input
                          type="month"
                          className="form-control"
                          value={weekdayForm.monthScope}
                          onChange={(e) => setWeekdayForm((prev) => ({ ...prev, monthScope: e.target.value }))}
                          disabled={!canSchedule || data?.needsUpgrade}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Shift</label>
                        <ShiftSelect
                          shifts={shiftOptionsForForms}
                          value={weekdayForm.shiftId}
                          onChange={(e) => setWeekdayForm((prev) => ({ ...prev, shiftId: e.target.value }))}
                          disabled={!canSchedule || data?.needsUpgrade}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Custom Start</label>
                        <input
                          type="time"
                          className="form-control"
                          value={weekdayForm.customStart}
                          onChange={(e) => setWeekdayForm((prev) => ({ ...prev, customStart: e.target.value }))}
                          disabled={!canSchedule || data?.needsUpgrade}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Custom End</label>
                        <input
                          type="time"
                          className="form-control"
                          value={weekdayForm.customEnd}
                          onChange={(e) => setWeekdayForm((prev) => ({ ...prev, customEnd: e.target.value }))}
                          disabled={!canSchedule || data?.needsUpgrade}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Notes</label>
                        <input
                          type="text"
                          className="form-control"
                          value={weekdayForm.notes}
                          onChange={(e) => setWeekdayForm((prev) => ({ ...prev, notes: e.target.value }))}
                          disabled={!canSchedule || data?.needsUpgrade}
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={saving || !canSchedule || data?.needsUpgrade}
                    >
                      <i className="fa-solid fa-floppy-disk" /> Save Override
                    </button>
                  </form>
                </div>
              </div>

              <div className={`sched-panel ${activeTab === 'month' ? 'active' : ''}`}>
                <div className="card form-card">
                  <div className="form-card-title">Set different shifts for each day of the week for a whole month</div>
                  <p className="text-muted text-sm" style={{ marginBottom: 16 }}>
                    Leave a day blank to use the default shift
                  </p>
                  <form onSubmit={handleSaveMonth}>
                    <div className="form-group" style={{ marginBottom: 16, maxWidth: 200 }}>
                      <label className="form-label">Month <span className="req">*</span></label>
                      <input
                        type="month"
                        className="form-control"
                        value={monthForm.overrideMonth}
                        onChange={(e) => setMonthForm((prev) => ({ ...prev, overrideMonth: e.target.value }))}
                        required
                        disabled={!canSchedule || data?.needsUpgrade}
                      />
                    </div>
                    <div className="month-day-grid">
                      {ALL_DAYS.map((d) => (
                        <div key={d} className="month-day-card">
                          <div className={`month-day-title ${d >= 6 ? 'weekend' : ''}`}>{DAY_NAMES[d]}</div>
                          <ShiftSelect
                            shifts={shiftOptionsForForms}
                            value={monthForm.days[d].shiftId}
                            includeDefault
                            onChange={(e) => setMonthForm((prev) => ({
                              ...prev,
                              days: {
                                ...prev.days,
                                [d]: { ...prev.days[d], shiftId: e.target.value },
                              },
                            }))}
                            disabled={!canSchedule || data?.needsUpgrade}
                          />
                          <div className="month-time-row">
                            <input
                              type="time"
                              className="form-control"
                              style={{ fontSize: 12 }}
                              value={monthForm.days[d].customStart}
                              onChange={(e) => setMonthForm((prev) => ({
                                ...prev,
                                days: {
                                  ...prev.days,
                                  [d]: { ...prev.days[d], customStart: e.target.value },
                                },
                              }))}
                              disabled={!canSchedule || data?.needsUpgrade}
                            />
                            <input
                              type="time"
                              className="form-control"
                              style={{ fontSize: 12 }}
                              value={monthForm.days[d].customEnd}
                              onChange={(e) => setMonthForm((prev) => ({
                                ...prev,
                                days: {
                                  ...prev.days,
                                  [d]: { ...prev.days[d], customEnd: e.target.value },
                                },
                              }))}
                              disabled={!canSchedule || data?.needsUpgrade}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="form-group" style={{ maxWidth: 400, marginBottom: 16 }}>
                      <label className="form-label">Notes</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Ramadan schedule"
                        value={monthForm.notes}
                        onChange={(e) => setMonthForm((prev) => ({ ...prev, notes: e.target.value }))}
                        disabled={!canSchedule || data?.needsUpgrade}
                      />
                    </div>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={saving || !canSchedule || data?.needsUpgrade}
                    >
                      <i className="fa-solid fa-floppy-disk" /> Save Monthly Pattern
                    </button>
                  </form>
                </div>
              </div>

              {overrides.length > 0 && (
                <div className="card overrides-card">
                  <div className="overrides-header">Active Overrides</div>
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Type</th>
                          <th>When</th>
                          <th>Shift</th>
                          <th>Custom Times</th>
                          <th>Notes</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {overrides.map((ov) => (
                          <tr key={ov.id}>
                            <td>
                              <span className={`badge ${overrideTypeBadge(ov.overrideType)}`}>
                                {ov.overrideType.charAt(0).toUpperCase() + ov.overrideType.slice(1)}
                              </span>
                            </td>
                            <td style={{ fontSize: 13 }}>{formatOverrideWhen(ov)}</td>
                            <td style={{ fontSize: 13 }}>
                              {ov.shiftName || <span className="text-muted">Rest Day</span>}
                            </td>
                            <td className="time-mono">
                              {formatTimeShort(ov.customStart)}
                              {ov.customStart && ov.customEnd ? ' – ' : ''}
                              {formatTimeShort(ov.customEnd)}
                            </td>
                            <td style={{ fontSize: 12.5, color: 'var(--gray-500)' }}>{ov.notes || ''}</td>
                            <td>
                              {canSchedule && (
                                <button
                                  type="button"
                                  className="btn btn-danger btn-xs"
                                  onClick={() => handleDeleteOverride(ov.id)}
                                  aria-label="Delete override"
                                >
                                  <i className="fa-solid fa-trash" />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="card empty-panel">
              <i className="fa-solid fa-user-clock" />
              Select an employee to manage their shift schedule.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
