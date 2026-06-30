import { useCallback, useEffect, useState } from 'react'
import Toast from '../components/Toast'
import {
  createHoliday,
  deleteHoliday,
  deleteWorkingDayOverride,
  fetchHolidaysPage,
  getYearOptions,
  saveWorkingDayOverride,
  updateHoliday,
} from '../services/holidaysApi'
import { canViewPage } from '../utils/permissions'
import '../styles/holidays-page.css'
import '../styles/dashboard.css'
import '../styles/time-requests-admin-page.css'
import '../styles/company-settings-page.css'
import '../styles/fbr-payments-page.css'

const EMPTY_HOLIDAY = {
  holidayDate: new Date().toISOString().slice(0, 10),
  name: '',
  description: '',
  isOptional: false,
}

const EMPTY_OVERRIDE = {
  overrideDate: new Date().toISOString().slice(0, 10),
  isWorking: true,
  reason: '',
}

function getYearFromQuery() {
  const year = Number(new URLSearchParams(window.location.search).get('year'))
  const current = new Date().getFullYear()
  return year >= current - 2 && year <= current + 1 ? year : current
}

function syncYearQuery(year) {
  const url = new URL(window.location.href)
  url.searchParams.set('year', String(year))
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}`)
}

function Modal({ open, onClose, title, children, footer }) {
  if (!open) return null
  return (
    <div className="tr-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="tr-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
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

function HolidayFormFields({ form, setForm }) {
  return (
    <>
      <div className="form-grid-2">
        <div className="form-group">
          <label className="form-label">Date <span className="req">*</span></label>
          <input type="date" className="form-control" required value={form.holidayDate} onChange={(e) => setForm((p) => ({ ...p, holidayDate: e.target.value }))} />
        </div>
        <div className="form-group">
          <label className="form-label">Holiday Name <span className="req">*</span></label>
          <input type="text" className="form-control" required placeholder="e.g. Eid ul Fitr" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Description</label>
        <input type="text" className="form-control" placeholder="e.g. Islamic holiday (date may vary)" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
      </div>
      <div className="form-group">
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
          <input type="checkbox" checked={form.isOptional} onChange={(e) => setForm((p) => ({ ...p, isOptional: e.target.checked }))} style={{ width: 15, height: 15 }} />
          <span>
            Optional / Restricted Holiday
            <span style={{ fontSize: 12, color: 'var(--gray-400)' }}> (not mandatory for all employees)</span>
          </span>
        </label>
      </div>
    </>
  )
}

export default function HolidaysPage({ user }) {
  const canAccess = canViewPage(user, 'holidays')
  const [filterYear, setFilterYear] = useState(getYearFromQuery())
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [saving, setSaving] = useState(false)
  const [showAdd, setShowAdd] = useState(false)
  const [editHoliday, setEditHoliday] = useState(null)
  const [showOverride, setShowOverride] = useState(false)
  const [addForm, setAddForm] = useState(EMPTY_HOLIDAY)
  const [overrideForm, setOverrideForm] = useState(EMPTY_OVERRIDE)

  const load = useCallback(async (year) => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchHolidaysPage(year)
      setData(result)
      setFilterYear(result.filterYear)
      syncYearQuery(result.filterYear)
    } catch (err) {
      setError(err.message || 'Failed to load holidays.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!canAccess) return
    load(getYearFromQuery())
  }, [canAccess, load])

  function showToast(message, type = 'success') {
    setToast({ message, type })
  }

  function buildHolidayPayload(form) {
    return {
      holidayDate: form.holidayDate,
      name: form.name,
      description: form.description || null,
      isOptional: form.isOptional,
    }
  }

  async function handleCreate(e) {
    e.preventDefault()
    setSaving(true)
    try {
      const result = await createHoliday(buildHolidayPayload(addForm))
      showToast(result.message)
      setShowAdd(false)
      setAddForm(EMPTY_HOLIDAY)
      const year = Number(addForm.holidayDate.slice(0, 4)) || filterYear
      await load(year)
    } catch (err) {
      showToast(err.message || 'Failed to add holiday.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleUpdate(e) {
    e.preventDefault()
    if (!editHoliday) return
    setSaving(true)
    try {
      const result = await updateHoliday(editHoliday.id, buildHolidayPayload(editHoliday))
      showToast(result.message)
      setEditHoliday(null)
      const year = Number(editHoliday.holidayDate.slice(0, 4)) || filterYear
      await load(year)
    } catch (err) {
      showToast(err.message || 'Failed to update holiday.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteHoliday(id) {
    if (!window.confirm('Remove this holiday?')) return
    try {
      const result = await deleteHoliday(id)
      showToast(result.message, 'warning')
      await load(filterYear)
    } catch (err) {
      showToast(err.message || 'Failed to delete holiday.', 'error')
    }
  }

  async function handleSaveOverride(e) {
    e.preventDefault()
    setSaving(true)
    try {
      const result = await saveWorkingDayOverride({
        overrideDate: overrideForm.overrideDate,
        isWorking: overrideForm.isWorking,
        reason: overrideForm.reason || null,
      })
      showToast(result.message)
      setShowOverride(false)
      setOverrideForm(EMPTY_OVERRIDE)
      const year = Number(overrideForm.overrideDate.slice(0, 4)) || filterYear
      await load(year)
      document.getElementById('overrides')?.scrollIntoView({ behavior: 'smooth' })
    } catch (err) {
      showToast(err.message || 'Failed to save override.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteOverride(id) {
    if (!window.confirm('Remove this override?')) return
    try {
      const result = await deleteWorkingDayOverride(id)
      showToast(result.message, 'warning')
      await load(filterYear)
    } catch (err) {
      showToast(err.message || 'Failed to delete override.', 'error')
    }
  }

  if (!canAccess) {
    return <div className="card" style={{ padding: 24 }}><p>You do not have permission to view holidays.</p></div>
  }

  if (loading && !data) {
    return <div className="card" style={{ padding: 24 }}>Loading public holidays...</div>
  }

  if (error && !data) {
    return <div className="card" style={{ padding: 24 }}><p>{error}</p></div>
  }

  const summary = data?.summary ?? {}
  const monthGroups = data?.holidaysByMonth ?? []
  const overrides = data?.overrides ?? []
  const yearOptions = getYearOptions()

  return (
    <div className="holidays-page company-settings-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="section-header mb-3" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 600 }}>
            <i className="fa-solid fa-calendar-day" style={{ color: 'var(--primary)', marginRight: 8 }} />
            Public Holidays
          </h2>
          <p className="text-muted text-sm mt-1">Manage company public holidays — these days are excluded from payroll absent deductions</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select
            className="form-select"
            style={{ width: 90 }}
            value={filterYear}
            onChange={(e) => {
              const year = Number(e.target.value)
              setFilterYear(year)
              syncYearQuery(year)
              load(year)
            }}
          >
            {yearOptions.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          {data?.canManage && (
            <button type="button" className="btn btn-primary" onClick={() => setShowAdd(true)}>
              <i className="fa-solid fa-plus" /> Add Holiday
            </button>
          )}
        </div>
      </div>

      <div className="stats-grid mb-3" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="stat-card">
          <div className="stat-icon blue"><i className="fa-solid fa-calendar-xmark" /></div>
          <div className="stat-label">Total Holidays {filterYear}</div>
          <div className="stat-value">{summary.total ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><i className="fa-solid fa-star" /></div>
          <div className="stat-label">Mandatory</div>
          <div className="stat-value">{summary.mandatory ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon amber"><i className="fa-solid fa-star-half-stroke" /></div>
          <div className="stat-label">Optional</div>
          <div className="stat-value">{summary.optional ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon teal"><i className="fa-solid fa-calendar-check" /></div>
          <div className="stat-label">Remaining {filterYear}</div>
          <div className="stat-value">{summary.remaining ?? 0}</div>
        </div>
      </div>

      {monthGroups.length === 0 ? (
        <div className="card" style={{ padding: 48, textAlign: 'center', color: 'var(--gray-400)' }}>
          <i className="fa-solid fa-calendar-day" style={{ fontSize: 48, display: 'block', marginBottom: 12, opacity: 0.3 }} />
          No holidays added for {filterYear}. Click &quot;Add Holiday&quot; to get started.
        </div>
      ) : (
        <div className="holiday-month-grid">
          {monthGroups.map((group) => (
            <div key={group.month} className="card holiday-month-card">
              <div className="holiday-month-header">
                {group.monthLabel} {filterYear}
                <span style={{ opacity: 0.7, fontWeight: 400 }}>
                  {' '}({group.holidays.length} {group.holidays.length > 1 ? 'holidays' : 'holiday'})
                </span>
              </div>
              {group.holidays.map((holiday) => (
                <div key={holiday.id} className="holiday-row">
                  <div className={`holiday-date-badge ${holiday.isOptional ? 'optional' : 'mandatory'}`}>
                    {String(holiday.dayNumber).padStart(2, '0')}
                    <div className="day-name">{holiday.dayLabel}</div>
                  </div>
                  <div className="holiday-info">
                    <div className="holiday-name">{holiday.name}</div>
                    {holiday.description && <div className="holiday-desc">{holiday.description}</div>}
                    {holiday.isOptional && <span className="optional-pill">Optional</span>}
                  </div>
                  {data?.canManage && (
                    <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        title="Edit"
                        onClick={() => setEditHoliday({ ...holiday })}
                      >
                        <i className="fa-solid fa-pen" />
                      </button>
                      <button type="button" className="btn btn-danger btn-xs" title="Delete" onClick={() => handleDeleteHoliday(holiday.id)}>
                        <i className="fa-solid fa-trash" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      <div className="overrides-section" id="overrides">
        <div className="section-header mb-3" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 600 }}>
              <i className="fa-solid fa-calendar-plus" style={{ color: 'var(--primary)', marginRight: 8 }} />
              Working Day Overrides
            </h2>
            <p className="text-muted text-sm mt-1">Make a weekend day a working day, or a working day non-working for a specific date</p>
          </div>
          {data?.canManage && (
            <button type="button" className="btn btn-outline" onClick={() => setShowOverride(true)}>
              <i className="fa-solid fa-plus" /> Add Override
            </button>
          )}
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {overrides.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--gray-400)' }}>
              No overrides for {filterYear}. Use this to make a Saturday a working day, or declare a specific day as non-working.
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Day</th>
                    <th>Type</th>
                    <th>Reason</th>
                    <th>Added By</th>
                    {data?.canManage && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {overrides.map((row) => (
                    <tr key={row.id}>
                      <td><strong>{row.dateLabel}</strong></td>
                      <td>{row.dayLabel}</td>
                      <td>
                        {row.isWorking ? (
                          <span className="badge badge-green"><i className="fa-solid fa-briefcase" /> Working Day</span>
                        ) : (
                          <span className="badge badge-gray"><i className="fa-solid fa-ban" /> Non-working Day</span>
                        )}
                      </td>
                      <td style={{ fontSize: 13, color: 'var(--gray-500)' }}>{row.reason || '—'}</td>
                      <td style={{ fontSize: 12, color: 'var(--gray-400)' }}>{row.createdByName || '—'}</td>
                      {data?.canManage && (
                        <td>
                          <button type="button" className="btn btn-danger btn-xs" onClick={() => handleDeleteOverride(row.id)}>
                            <i className="fa-solid fa-trash" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Modal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        title="Add Public Holiday"
        footer={(
          <div className="tr-modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setShowAdd(false)}>Cancel</button>
            <button type="submit" form="add-holiday-form" className="btn btn-primary" disabled={saving}>
              <i className="fa-solid fa-floppy-disk" /> Save Holiday
            </button>
          </div>
        )}
      >
        <form id="add-holiday-form" onSubmit={handleCreate}>
          <div className="tr-modal-body">
            <HolidayFormFields form={addForm} setForm={setAddForm} />
          </div>
        </form>
      </Modal>

      <Modal
        open={!!editHoliday}
        onClose={() => setEditHoliday(null)}
        title="Edit Holiday"
        footer={(
          <div className="tr-modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setEditHoliday(null)}>Cancel</button>
            <button type="submit" form="edit-holiday-form" className="btn btn-primary" disabled={saving}>
              <i className="fa-solid fa-floppy-disk" /> Update
            </button>
          </div>
        )}
      >
        {editHoliday && (
          <form id="edit-holiday-form" onSubmit={handleUpdate}>
            <div className="tr-modal-body">
              <HolidayFormFields form={editHoliday} setForm={setEditHoliday} />
            </div>
          </form>
        )}
      </Modal>

      {data?.canManage && (
        <Modal
          open={showOverride}
          onClose={() => setShowOverride(false)}
          title="Add Working Day Override"
          footer={(
            <div className="tr-modal-footer">
              <button type="button" className="btn btn-outline" onClick={() => setShowOverride(false)}>Cancel</button>
              <button type="submit" form="add-override-form" className="btn btn-primary" disabled={saving}>
                <i className="fa-solid fa-floppy-disk" /> Save Override
              </button>
            </div>
          )}
        >
          <form id="add-override-form" onSubmit={handleSaveOverride}>
            <div className="tr-modal-body">
              <div className="form-group">
                <label className="form-label">Date <span className="req">*</span></label>
                <input type="date" className="form-control" required value={overrideForm.overrideDate} onChange={(e) => setOverrideForm((p) => ({ ...p, overrideDate: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Type</label>
                <select className="form-select" value={overrideForm.isWorking ? '1' : '0'} onChange={(e) => setOverrideForm((p) => ({ ...p, isWorking: e.target.value === '1' }))}>
                  <option value="1">Working Day (make a weekend day a working day)</option>
                  <option value="0">Non-working Day (close a regular working day)</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reason</label>
                <input type="text" className="form-control" placeholder="e.g. Compensation for Eid holiday, Company event" value={overrideForm.reason} onChange={(e) => setOverrideForm((p) => ({ ...p, reason: e.target.value }))} />
              </div>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
