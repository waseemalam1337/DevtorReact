import { useEffect, useState } from 'react'
import AttendanceModal from './AttendanceModal'
import { terminateEmployee } from '../services/employeesApi'

const TERMINATION_REASONS = [
  { value: 'Resignation', label: 'Resignation' },
  { value: 'End of Contract', label: 'End of Contract' },
  { value: 'Redundancy', label: 'Redundancy' },
  { value: 'Misconduct', label: 'Misconduct' },
  { value: 'Performance', label: 'Poor Performance' },
  { value: 'Retirement', label: 'Retirement' },
  { value: 'Mutual Agreement', label: 'Mutual Agreement' },
  { value: 'Other', label: 'Other' },
]

function todayInput() {
  return new Date().toISOString().slice(0, 10)
}

function emptyForm() {
  return {
    terminationDate: todayInput(),
    lastWorkingDay: todayInput(),
    terminationReason: '',
    noticePeriodDays: 30,
    gratuityAmount: 0,
    exitInterviewDone: false,
    terminationNotes: '',
  }
}

export default function EmployeeTerminateModal({
  open,
  employee,
  onClose,
  onTerminated,
}) {
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setForm(emptyForm())
    setError('')
  }, [open, employee?.id])

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!employee?.id) return

    if (!window.confirm('Confirm termination? This action will be logged.')) return

    setSaving(true)
    setError('')

    try {
      const result = await terminateEmployee(employee.id, {
        terminationDate: form.terminationDate,
        terminationReason: form.terminationReason,
        terminationNotes: form.terminationNotes.trim() || undefined,
        lastWorkingDay: form.lastWorkingDay || null,
        noticePeriodDays: Number(form.noticePeriodDays) || 0,
        gratuityAmount: Number(form.gratuityAmount) || 0,
        exitInterviewDone: form.exitInterviewDone,
      })
      onTerminated?.(result.message)
      onClose()
    } catch (err) {
      setError(err.message ?? 'Failed to terminate employee.')
    } finally {
      setSaving(false)
    }
  }

  if (!open || !employee) return null

  return (
    <AttendanceModal open={open} onClose={onClose} maxWidth={560}>
      <div className="emp-term-modal-header">
        <div className="emp-term-modal-title">
          <i className="fa-solid fa-user-slash" aria-hidden="true" />
          Terminate Employee
        </div>
        <button type="button" className="emp-term-modal-close" onClick={onClose} aria-label="Close">
          &times;
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="emp-modal-body">
          <div className="emp-term-warning-box">
            <div className="emp-term-warning-name">{employee.name}</div>
            {employee.designation && (
              <div className="emp-term-warning-desig">{employee.designation}</div>
            )}
            <div className="emp-term-warning-note">
              <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
              This will mark the employee as terminated. They will lose system access.
            </div>
          </div>

          {error && <div className="emp-edit-error">{error}</div>}

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="term-date">
                Termination Date <span className="req">*</span>
              </label>
              <input
                id="term-date"
                type="date"
                className="form-control"
                value={form.terminationDate}
                onChange={(e) => updateField('terminationDate', e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="term-last-day">Last Working Day</label>
              <input
                id="term-last-day"
                type="date"
                className="form-control"
                value={form.lastWorkingDay}
                onChange={(e) => updateField('lastWorkingDay', e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="term-reason">
                Termination Reason <span className="req">*</span>
              </label>
              <select
                id="term-reason"
                className="form-select"
                value={form.terminationReason}
                onChange={(e) => updateField('terminationReason', e.target.value)}
                required
              >
                <option value="">Select reason…</option>
                {TERMINATION_REASONS.map((reason) => (
                  <option key={reason.value} value={reason.value}>{reason.label}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="term-notice">Notice Period (days)</label>
              <input
                id="term-notice"
                type="number"
                className="form-control"
                min="0"
                value={form.noticePeriodDays}
                onChange={(e) => updateField('noticePeriodDays', e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="term-gratuity">Gratuity Amount (PKR)</label>
              <input
                id="term-gratuity"
                type="number"
                className="form-control"
                min="0"
                step="0.01"
                value={form.gratuityAmount}
                onChange={(e) => updateField('gratuityAmount', e.target.value)}
              />
            </div>
            <div className="form-group emp-term-checkbox-wrap">
              <label className="emp-term-checkbox-label">
                <input
                  type="checkbox"
                  checked={form.exitInterviewDone}
                  onChange={(e) => updateField('exitInterviewDone', e.target.checked)}
                />
                Exit Interview Done
              </label>
            </div>
            <div className="form-group emp-term-notes-wrap">
              <label className="form-label" htmlFor="term-notes">Additional Notes</label>
              <textarea
                id="term-notes"
                className="form-control"
                rows={3}
                value={form.terminationNotes}
                onChange={(e) => updateField('terminationNotes', e.target.value)}
                placeholder="Any additional details about the termination…"
              />
            </div>
          </div>
        </div>

        <div className="emp-modal-footer">
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-danger" disabled={saving}>
            <i className="fa-solid fa-user-slash" aria-hidden="true" />
            {saving ? 'Terminating…' : 'Confirm Termination'}
          </button>
        </div>
      </form>
    </AttendanceModal>
  )
}
