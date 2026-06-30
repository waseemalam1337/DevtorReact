import { useCallback, useEffect, useMemo, useState } from 'react'
import Toast from '../components/Toast'
import {
  assignShift,
  bulkAssignShift,
  createShift,
  deleteShift,
  fetchShiftHistory,
  fetchShiftsPage,
  updateShift,
} from '../services/shiftsApi'
import { getInitials } from '../utils/roles'
import { canViewPage } from '../utils/permissions'
import '../styles/shifts-page.css'
import '../styles/dashboard.css'
import '../styles/company-settings-page.css'

const DAY_NAMES = { 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat', 7: 'Sun' }
const ALL_DAYS = [1, 2, 3, 4, 5, 6, 7]

const DEFAULT_SHIFT_FORM = {
  name: '',
  startTime: '09:00',
  endTime: '18:00',
  breakMinutes: 60,
  graceMinutes: 15,
  daysOfWeek: [1, 2, 3, 4, 5],
  isNightShift: false,
  status: 'active',
  companyId: '',
}

function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

function getTabFromQuery() {
  const tab = new URLSearchParams(window.location.search).get('tab')
  return tab === 'assign' ? 'assign' : 'shifts'
}

function syncTabQuery(tab) {
  const url = new URL(window.location.href)
  if (tab === 'assign') url.searchParams.set('tab', 'assign')
  else url.searchParams.delete('tab')
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}`)
}

function formatHistoryDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function ShiftModal({ open, title, onClose, children, footer, wide, history, headerVariant, bodyClassName }) {
  if (!open) return null

  return (
    <div className="shift-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`shift-modal ${wide ? 'wide' : ''} ${history ? 'history' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className={`shift-modal-header ${headerVariant || ''}`}>
          <div className="shift-modal-title">{title}</div>
          <button type="button" className="shift-modal-close" onClick={onClose} aria-label="Close">&times;</button>
        </div>
        <div className={bodyClassName || 'shift-modal-body'}>{children}</div>
        {footer && <div className="shift-modal-footer">{footer}</div>}
      </div>
    </div>
  )
}

function DayPills({ days }) {
  return (
    <div style={{ marginBottom: 12 }}>
      {ALL_DAYS.map((d) => (
        <span key={d} className={`day-pill ${days.includes(d) ? 'day-on' : 'day-off'}`}>
          {DAY_NAMES[d]}
        </span>
      ))}
    </div>
  )
}

function ShiftFormFields({ form, setForm, showCompany, companies }) {
  function toggleDay(day) {
    setForm((prev) => {
      const days = prev.daysOfWeek.includes(day)
        ? prev.daysOfWeek.filter((d) => d !== day)
        : [...prev.daysOfWeek, day].sort((a, b) => a - b)
      return { ...prev, daysOfWeek: days.length ? days : [day] }
    })
  }

  return (
    <>
      {showCompany && (
        <div className="form-group">
          <label className="form-label">Company <span className="req">*</span></label>
          <select
            className="form-select"
            value={form.companyId}
            onChange={(e) => setForm((prev) => ({ ...prev, companyId: e.target.value }))}
            required
          >
            {companies.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      )}
      <div className="form-group">
        <label className="form-label">Shift Name <span className="req">*</span></label>
        <input
          type="text"
          className="form-control"
          value={form.name}
          onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
          required
          placeholder="e.g. Morning Shift, Night Shift"
        />
      </div>
      <div className="form-grid-2">
        <div className="form-group">
          <label className="form-label">Start Time <span className="req">*</span></label>
          <input
            type="time"
            className="form-control"
            value={form.startTime}
            onChange={(e) => setForm((prev) => ({ ...prev, startTime: e.target.value }))}
            required
          />
        </div>
        <div className="form-group">
          <label className="form-label">End Time <span className="req">*</span></label>
          <input
            type="time"
            className="form-control"
            value={form.endTime}
            onChange={(e) => setForm((prev) => ({ ...prev, endTime: e.target.value }))}
            required
          />
        </div>
        <div className="form-group">
          <label className="form-label">Break Allowance (min)</label>
          <input
            type="number"
            className="form-control"
            value={form.breakMinutes}
            min={0}
            max={480}
            onChange={(e) => setForm((prev) => ({ ...prev, breakMinutes: Number(e.target.value) }))}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Grace Period (min)</label>
          <input
            type="number"
            className="form-control"
            value={form.graceMinutes}
            min={0}
            max={60}
            onChange={(e) => setForm((prev) => ({ ...prev, graceMinutes: Number(e.target.value) }))}
          />
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Working Days</label>
        <div className="days-checkboxes">
          {ALL_DAYS.map((d) => (
            <label key={d} className="day-check-label">
              <input
                type="checkbox"
                checked={form.daysOfWeek.includes(d)}
                onChange={() => toggleDay(d)}
              />
              {DAY_NAMES[d]}
            </label>
          ))}
        </div>
      </div>
      <div className="form-group">
        <label className="day-check-label">
          <input
            type="checkbox"
            checked={form.isNightShift}
            onChange={(e) => setForm((prev) => ({ ...prev, isNightShift: e.target.checked }))}
          />
          Night shift (crosses midnight)
        </label>
      </div>
      <div className="form-group">
        <label className="form-label">Status</label>
        <select
          className="form-select"
          value={form.status}
          onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
        >
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>
    </>
  )
}

export default function ShiftsPage({ user }) {
  const canAccess = canViewPage(user, 'shifts')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [activeTab, setActiveTab] = useState(getTabFromQuery)
  const [saving, setSaving] = useState(false)
  const [showAdd, setShowAdd] = useState(false)
  const [editTarget, setEditTarget] = useState(null)
  const [addForm, setAddForm] = useState(DEFAULT_SHIFT_FORM)
  const [editForm, setEditForm] = useState(DEFAULT_SHIFT_FORM)
  const [assignForms, setAssignForms] = useState({})
  const [assigningId, setAssigningId] = useState(null)
  const [showBulk, setShowBulk] = useState(false)
  const [bulkShiftId, setBulkShiftId] = useState('')
  const [bulkDate, setBulkDate] = useState(todayStr)
  const [bulkSelected, setBulkSelected] = useState(() => new Set())
  const [historyTarget, setHistoryTarget] = useState(null)
  const [historyItems, setHistoryItems] = useState([])
  const [historyLoading, setHistoryLoading] = useState(false)

  const loadPage = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchShiftsPage()
      setData(result)
      if (result.companies?.length) {
        setAddForm((prev) => ({
          ...prev,
          companyId: prev.companyId || String(result.companies[0].id),
        }))
      }
      const forms = {}
      result.employees.forEach((emp) => {
        forms[emp.id] = {
          shiftId: emp.shiftId ? String(emp.shiftId) : '',
          effectiveDate: todayStr(),
          notes: '',
        }
      })
      setAssignForms(forms)
    } catch (err) {
      setError(err.message || 'Failed to load shifts.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!canAccess) return
    setActiveTab(getTabFromQuery())
    loadPage()
  }, [canAccess, loadPage])

  const departments = useMemo(() => {
    const names = [...new Set((data?.employees ?? []).map((e) => e.departmentName).filter(Boolean))]
    return names.sort()
  }, [data?.employees])

  function showToast(message, type = 'success') {
    setToast({ message, type })
  }

  function switchTab(tab) {
    setActiveTab(tab)
    syncTabQuery(tab)
  }

  function openAddModal() {
    setAddForm({
      ...DEFAULT_SHIFT_FORM,
      companyId: data?.companies?.length ? String(data.companies[0].id) : '',
    })
    setShowAdd(true)
  }

  function openEditModal(shift) {
    setEditTarget(shift)
    setEditForm({
      name: shift.name,
      startTime: shift.startTime,
      endTime: shift.endTime,
      breakMinutes: shift.breakMinutes,
      graceMinutes: shift.graceMinutes,
      daysOfWeek: [...shift.daysOfWeek],
      isNightShift: shift.isNightShift,
      status: shift.status,
      companyId: String(shift.companyId),
    })
  }

  function buildShiftPayload(form) {
    return {
      name: form.name.trim(),
      startTime: form.startTime,
      endTime: form.endTime,
      breakMinutes: form.breakMinutes,
      graceMinutes: form.graceMinutes,
      daysOfWeek: form.daysOfWeek,
      isNightShift: form.isNightShift,
      status: form.status,
      companyId: form.companyId ? Number(form.companyId) : undefined,
    }
  }

  async function handleCreate(event) {
    event.preventDefault()
    setSaving(true)
    try {
      const result = await createShift(buildShiftPayload(addForm))
      showToast(result.message)
      setShowAdd(false)
      await loadPage()
    } catch (err) {
      showToast(err.message || 'Failed to create shift.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleUpdate(event) {
    event.preventDefault()
    if (!editTarget) return
    setSaving(true)
    try {
      const result = await updateShift(editTarget.id, buildShiftPayload(editForm))
      showToast(result.message)
      setEditTarget(null)
      await loadPage()
    } catch (err) {
      showToast(err.message || 'Failed to update shift.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(shift) {
    if (!window.confirm('Delete this shift? Employees will be unassigned.')) return
    setSaving(true)
    try {
      const result = await deleteShift(shift.id)
      showToast(result.message)
      await loadPage()
    } catch (err) {
      showToast(err.message || 'Failed to delete shift.', 'error')
    } finally {
      setSaving(false)
    }
  }

  function updateAssignForm(empId, field, value) {
    setAssignForms((prev) => ({
      ...prev,
      [empId]: { ...prev[empId], [field]: value },
    }))
  }

  async function handleAssign(empId) {
    const form = assignForms[empId]
    if (!form) return

    setAssigningId(empId)
    try {
      const result = await assignShift({
        employeeId: empId,
        shiftId: form.shiftId ? Number(form.shiftId) : null,
        effectiveDate: form.effectiveDate,
        notes: form.notes.trim() || undefined,
      })
      showToast(result.message)
      await loadPage()
      switchTab('assign')
    } catch (err) {
      showToast(err.message || 'Failed to assign shift.', 'error')
    } finally {
      setAssigningId(null)
    }
  }

  async function handleBulkAssign(event) {
    event.preventDefault()
    if (bulkSelected.size === 0) {
      showToast('Select at least one employee.', 'error')
      return
    }

    setSaving(true)
    try {
      const result = await bulkAssignShift({
        employeeIds: Array.from(bulkSelected),
        shiftId: bulkShiftId ? Number(bulkShiftId) : null,
        effectiveDate: bulkDate,
      })
      showToast(result.message)
      setShowBulk(false)
      setBulkSelected(new Set())
      await loadPage()
      switchTab('assign')
    } catch (err) {
      showToast(err.message || 'Failed to bulk assign.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function openHistory(emp) {
    setHistoryTarget(emp)
    setHistoryItems([])
    setHistoryLoading(true)
    try {
      const items = await fetchShiftHistory(emp.id)
      setHistoryItems(items)
    } catch {
      setHistoryItems(null)
    } finally {
      setHistoryLoading(false)
    }
  }

  function toggleBulkEmp(id, checked) {
    setBulkSelected((prev) => {
      const next = new Set(prev)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }

  function toggleAllBulk(state) {
    if (!data?.employees) return
    setBulkSelected(state ? new Set(data.employees.map((e) => e.id)) : new Set())
  }

  function toggleBulkByDept(dept) {
    const ids = (data?.employees ?? []).filter((e) => e.departmentName === dept).map((e) => e.id)
    setBulkSelected((prev) => {
      const next = new Set(prev)
      const allSelected = ids.every((id) => next.has(id))
      ids.forEach((id) => {
        if (allSelected) next.delete(id)
        else next.add(id)
      })
      return next
    })
  }

  if (!canAccess) {
    return (
      <div className="card" style={{ padding: 24 }}>
        <p>You do not have permission to view shifts.</p>
      </div>
    )
  }

  if (loading && !data) {
    return <div className="card" style={{ padding: 24 }}>Loading shifts...</div>
  }

  if (error && !data) {
    return <div className="card" style={{ padding: 24 }}><p>{error}</p></div>
  }

  const shifts = data?.shifts ?? []
  const employees = data?.employees ?? []
  const canManage = data?.canManage ?? false
  const showCompany = data?.showCompany ?? false
  const activeShiftsByCompany = data?.activeShiftsByCompany ?? {}

  return (
    <div className="shifts-page company-settings-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="section-header">
        <div>
          <h2>Shift Management</h2>
          <p className="text-muted text-sm mt-1">Define work shifts and assign them to employees</p>
        </div>
        {canManage && activeTab === 'shifts' && (
          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            <i className="fa-solid fa-plus" /> Create Shift
          </button>
        )}
      </div>

      <div className="shift-tab-bar">
        <button
          type="button"
          className={`shift-tab ${activeTab === 'shifts' ? 'active' : ''}`}
          onClick={() => switchTab('shifts')}
        >
          <i className="fa-solid fa-clock" /> Shifts ({shifts.length})
        </button>
        <button
          type="button"
          className={`shift-tab ${activeTab === 'assign' ? 'active' : ''}`}
          onClick={() => switchTab('assign')}
        >
          <i className="fa-solid fa-user-clock" /> Assign to Employees ({employees.length})
        </button>
      </div>

      <div className={`shift-panel ${activeTab === 'shifts' ? 'active' : ''}`}>
        {shifts.length > 0 ? (
          <div className="shift-grid">
            {shifts.map((shift) => (
              <div key={shift.id} className="shift-card">
                <div className="shift-card-header">
                  <div>
                    <div className="shift-card-name">{shift.name}</div>
                    {showCompany && shift.companyName && (
                      <div className="shift-card-company">{shift.companyName}</div>
                    )}
                  </div>
                  <span className={`badge ${shift.status === 'active' ? 'badge-green' : 'badge-gray'}`}>
                    {shift.status.charAt(0).toUpperCase() + shift.status.slice(1)}
                  </span>
                </div>

                <div className="shift-time-row">
                  <div className="shift-time-block">
                    <div className="shift-time-value start">{shift.startTime}</div>
                    <div className="shift-time-label">Start</div>
                  </div>
                  <div className="shift-time-line">
                    <span className="shift-duration">{shift.durationHours}h</span>
                  </div>
                  <div className="shift-time-block">
                    <div className="shift-time-value end">
                      {shift.endTime}
                      {shift.isNightShift && ' (+1)'}
                    </div>
                    <div className="shift-time-label">End{shift.isNightShift ? ' (+1)' : ''}</div>
                  </div>
                </div>

                <DayPills days={shift.daysOfWeek} />

                <div className="shift-meta">
                  <span><i className="fa-solid fa-coffee" style={{ marginRight: 4 }} />{shift.breakMinutes}m break</span>
                  <span><i className="fa-solid fa-hourglass-half" style={{ marginRight: 4 }} />{shift.graceMinutes}m grace</span>
                  <span>
                    <i className="fa-solid fa-users" style={{ marginRight: 4 }} />
                    {shift.assignedCount} employee{shift.assignedCount !== 1 ? 's' : ''}
                  </span>
                </div>

                {canManage && (
                  <div className="shift-actions">
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => openEditModal(shift)}>
                      <i className="fa-solid fa-pen" /> Edit
                    </button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(shift)}>
                      <i className="fa-solid fa-trash" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="card empty-shifts">
            <i className="fa-solid fa-clock" />
            <div style={{ fontSize: 15, fontWeight: 500, color: 'var(--gray-600)' }}>No shifts yet</div>
            <div className="text-sm mt-1 mb-3">Create your first shift to start managing employee schedules</div>
            {canManage && (
              <button type="button" className="btn btn-primary" onClick={openAddModal}>
                <i className="fa-solid fa-plus" /> Create Shift
              </button>
            )}
          </div>
        )}
      </div>

      <div className={`shift-panel ${activeTab === 'assign' ? 'active' : ''}`}>
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="assign-toolbar">
            <span className="assign-hint">Click the shift dropdown next to any employee to assign or change their shift.</span>
            {canManage && shifts.length > 0 && (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => { setBulkDate(todayStr()); setShowBulk(true) }}>
                <i className="fa-solid fa-users" /> Bulk Assign Shift
              </button>
            )}
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Employee</th>
                  {showCompany && <th>Company</th>}
                  <th>Department</th>
                  <th>Current Shift</th>
                  <th>Assign Shift</th>
                </tr>
              </thead>
              <tbody>
                {employees.map((emp) => {
                  const empShifts = activeShiftsByCompany[emp.companyId] ?? []
                  const form = assignForms[emp.id] ?? { shiftId: '', effectiveDate: todayStr(), notes: '' }

                  return (
                    <tr key={emp.id}>
                      <td>
                        <div className="employee-cell">
                          <div className="employee-avatar">{getInitials(emp.name)}</div>
                          <div>
                            <div className="employee-name">{emp.name}</div>
                            <div className="employee-email">{emp.email}</div>
                          </div>
                        </div>
                      </td>
                      {showCompany && <td style={{ fontSize: 13 }}>{emp.companyName || '—'}</td>}
                      <td>{emp.departmentName || '—'}</td>
                      <td>
                        {emp.shiftName ? (
                          <span className="badge badge-blue">
                            <i className="fa-solid fa-clock" style={{ marginRight: 4 }} />
                            {emp.shiftName}
                          </span>
                        ) : (
                          <span className="text-muted text-sm">No shift assigned</span>
                        )}
                      </td>
                      <td>
                        {empShifts.length === 0 ? (
                          <span className="no-shifts-warning">
                            <i className="fa-solid fa-circle-exclamation" />
                            No shifts for this company
                          </span>
                        ) : canManage ? (
                          <div className="assign-form-row">
                            <select
                              className="form-select assign-select"
                              value={form.shiftId}
                              onChange={(e) => updateAssignForm(emp.id, 'shiftId', e.target.value)}
                            >
                              <option value="">— No Shift —</option>
                              {empShifts.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.name} ({s.startTime}–{s.endTime})
                                </option>
                              ))}
                            </select>
                            <input
                              type="date"
                              className="form-control assign-date"
                              value={form.effectiveDate}
                              title="Effective from date"
                              onChange={(e) => updateAssignForm(emp.id, 'effectiveDate', e.target.value)}
                            />
                            <input
                              type="text"
                              className="form-control assign-notes"
                              placeholder="Note (optional)"
                              value={form.notes}
                              onChange={(e) => updateAssignForm(emp.id, 'notes', e.target.value)}
                            />
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={assigningId === emp.id}
                              onClick={() => handleAssign(emp.id)}
                            >
                              {assigningId === emp.id ? 'Saving...' : 'Assign'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              title="View shift history"
                              onClick={() => openHistory(emp)}
                            >
                              <i className="fa-solid fa-clock-rotate-left" />
                            </button>
                          </div>
                        ) : (
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => openHistory(emp)}>
                            <i className="fa-solid fa-clock-rotate-left" /> History
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
                {employees.length === 0 && (
                  <tr>
                    <td colSpan={showCompany ? 5 : 4} style={{ textAlign: 'center', padding: 30, color: 'var(--gray-400)' }}>
                      No employees found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <ShiftModal
        open={showAdd}
        title="Create Shift"
        onClose={() => setShowAdd(false)}
        footer={(
          <>
            <button type="button" className="btn btn-outline" onClick={() => setShowAdd(false)}>Cancel</button>
            <button type="submit" form="create-shift-form" className="btn btn-primary" disabled={saving}>
              <i className="fa-solid fa-plus" /> {saving ? 'Saving...' : 'Create Shift'}
            </button>
          </>
        )}
      >
        <form id="create-shift-form" onSubmit={handleCreate}>
          <ShiftFormFields
            form={addForm}
            setForm={setAddForm}
            showCompany={showCompany}
            companies={data?.companies ?? []}
          />
        </form>
      </ShiftModal>

      <ShiftModal
        open={!!editTarget}
        title="Edit Shift"
        onClose={() => setEditTarget(null)}
        footer={(
          <>
            <button type="button" className="btn btn-outline" onClick={() => setEditTarget(null)}>Cancel</button>
            <button type="submit" form="edit-shift-form" className="btn btn-primary" disabled={saving}>
              <i className="fa-solid fa-floppy-disk" /> {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </>
        )}
      >
        <form id="edit-shift-form" onSubmit={handleUpdate}>
          <ShiftFormFields
            form={editForm}
            setForm={setEditForm}
            showCompany={false}
            companies={[]}
          />
        </form>
      </ShiftModal>

      <ShiftModal
        open={!!historyTarget}
        history
        title={historyTarget ? `${historyTarget.name} — Shift History` : 'Shift History'}
        onClose={() => setHistoryTarget(null)}
        bodyClassName="history-body"
        footer={(
          <button type="button" className="btn btn-outline" onClick={() => setHistoryTarget(null)}>Close</button>
        )}
      >
        {historyLoading && (
          <div className="history-empty"><i className="fa-solid fa-spinner fa-spin" /> Loading…</div>
        )}
        {!historyLoading && historyItems === null && (
          <div className="history-empty" style={{ color: 'var(--danger)' }}>Failed to load history.</div>
        )}
        {!historyLoading && historyItems && historyItems.length === 0 && (
          <div className="history-empty">No shift history recorded.</div>
        )}
        {!historyLoading && historyItems && historyItems.length > 0 && (
          <table className="table" style={{ margin: 0 }}>
            <thead>
              <tr>
                <th>Effective Date</th>
                <th>Shift</th>
                <th>Assigned By</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {historyItems.map((row, idx) => (
                <tr key={`${row.effectiveDate}-${idx}`}>
                  <td style={{ fontFamily: 'var(--mono)' }}>{formatHistoryDate(row.effectiveDate)}</td>
                  <td>
                    {row.shiftName ? (
                      <span className="badge badge-blue">{row.shiftName}</span>
                    ) : (
                      <span className="text-muted">No shift</span>
                    )}
                  </td>
                  <td style={{ fontSize: 12.5 }}>{row.assignedByName || '—'}</td>
                  <td style={{ fontSize: 12.5, color: 'var(--gray-500)' }}>{row.notes || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </ShiftModal>

      <ShiftModal
        open={showBulk}
        wide
        headerVariant="primary"
        title={<><i className="fa-solid fa-users" style={{ marginRight: 8 }} />Bulk Assign Shift</>}
        onClose={() => setShowBulk(false)}
        footer={(
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setShowBulk(false)}>Cancel</button>
            <button type="submit" form="bulk-assign-form" className="btn btn-primary" disabled={saving}>
              <i className="fa-solid fa-user-clock" /> {saving ? 'Saving...' : 'Assign Shift'}
            </button>
          </>
        )}
      >
        <form id="bulk-assign-form" onSubmit={handleBulkAssign}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Shift to Assign <span className="req">*</span></label>
              <select
                className="form-select"
                value={bulkShiftId}
                onChange={(e) => setBulkShiftId(e.target.value)}
              >
                <option value="">— No Shift (Remove) —</option>
                {shifts.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.startTime}–{s.endTime})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Effective From Date</label>
              <input
                type="date"
                className="form-control"
                value={bulkDate}
                onChange={(e) => setBulkDate(e.target.value)}
              />
            </div>
          </div>

          <label className="form-label">Select Employees</label>
          <div className="bulk-emp-list">
            <div className="bulk-emp-toolbar">
              <button type="button" className="btn btn-outline btn-sm" onClick={() => toggleAllBulk(true)}>Select All</button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => toggleAllBulk(false)}>None</button>
              {departments.map((dept) => (
                <button key={dept} type="button" className="btn btn-outline btn-sm" onClick={() => toggleBulkByDept(dept)}>
                  {dept}
                </button>
              ))}
            </div>
            {employees.map((emp) => (
              <label key={emp.id} className="bulk-emp-row" data-dept={emp.departmentName || ''}>
                <input
                  type="checkbox"
                  checked={bulkSelected.has(emp.id)}
                  onChange={(e) => toggleBulkEmp(emp.id, e.target.checked)}
                />
                <div>
                  <div style={{ fontWeight: 500, fontSize: 13 }}>{emp.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--gray-400)' }}>
                    {emp.employeeCode || ''}{emp.employeeCode ? ' · ' : ''}{emp.departmentName || '—'}
                    {emp.shiftName ? <> · <span style={{ color: 'var(--primary)' }}>{emp.shiftName}</span></> : null}
                  </div>
                </div>
              </label>
            ))}
          </div>
          <div style={{ fontSize: 12, color: 'var(--gray-400)', marginTop: 6 }}>
            {bulkSelected.size} employee(s) selected
          </div>
        </form>
      </ShiftModal>
    </div>
  )
}
