import { useEffect, useMemo, useState } from 'react'
import AttendanceModal from './AttendanceModal'
import { fetchEmployee, updateEmployee } from '../services/employeesApi'
import { hasRole } from '../utils/roles'
import { getRoleLabel } from '../utils/roleLabels'

function toDateInput(value) {
  if (!value) return ''
  return String(value).slice(0, 10)
}

function todayInput() {
  return new Date().toISOString().slice(0, 10)
}

function emptyForm() {
  return {
    name: '',
    email: '',
    password: '',
    phone: '',
    cnic: '',
    designation: '',
    role: 'employee',
    departmentId: '',
    reportsToId: '',
    dateOfBirth: '',
    dateOfJoining: '',
    attendanceMandatory: true,
    basicSalary: 0,
    houseRentAllowance: 0,
    medicalAllowance: 0,
    transportAllowance: 0,
    otherAllowance: 0,
    annualLeaveQuota: 21,
    sickLeaveQuota: 10,
    bankName: '',
    bankAccountNo: '',
    bankIban: '',
    bankBranch: '',
    salaryEffectiveDate: todayInput(),
    salaryChangeReason: '',
  }
}

function mapDetailToForm(detail) {
  return {
    name: detail.name ?? '',
    email: detail.email ?? '',
    password: '',
    phone: detail.phone ?? '',
    cnic: detail.cnic ?? '',
    designation: detail.designation ?? '',
    role: detail.role ?? 'employee',
    departmentId: detail.departmentId ? String(detail.departmentId) : '',
    reportsToId: detail.reportsToId ? String(detail.reportsToId) : '',
    dateOfBirth: toDateInput(detail.dateOfBirth),
    dateOfJoining: toDateInput(detail.dateOfJoining),
    attendanceMandatory: detail.attendanceMandatory ?? true,
    basicSalary: detail.basicSalary ?? 0,
    houseRentAllowance: detail.houseRentAllowance ?? 0,
    medicalAllowance: detail.medicalAllowance ?? 0,
    transportAllowance: detail.transportAllowance ?? 0,
    otherAllowance: detail.otherAllowance ?? 0,
    annualLeaveQuota: detail.annualLeaveQuota ?? 21,
    sickLeaveQuota: detail.sickLeaveQuota ?? 10,
    bankName: detail.bankName ?? '',
    bankAccountNo: detail.bankAccountNo ?? '',
    bankIban: detail.bankIban ?? '',
    bankBranch: detail.bankBranch ?? '',
    salaryEffectiveDate: todayInput(),
    salaryChangeReason: '',
  }
}

export default function EmployeeEditModal({
  open,
  employeeId,
  user,
  onClose,
  onSaved,
}) {
  const [employeeIdDisplay, setEmployeeIdDisplay] = useState('')
  const [departments, setDepartments] = useState([])
  const [managers, setManagers] = useState([])
  const [roleOptions, setRoleOptions] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const canChangeRole = hasRole(user.role, 'superadmin', 'companyadmin')

  const displayRoles = useMemo(() => {
    const options = [...roleOptions]
    if (form.role && !options.some((r) => r.code === form.role)) {
      options.push({ code: form.role, name: getRoleLabel(form.role) })
    }
    return options.length ? options : [{ code: 'employee', name: 'Employee' }]
  }, [roleOptions, form.role])

  useEffect(() => {
    if (!open || !employeeId) return

    let cancelled = false
    setLoading(true)
    setError('')
    setForm(emptyForm())

    fetchEmployee(employeeId)
      .then((detail) => {
        if (cancelled) return
        setEmployeeIdDisplay(detail.employeeId ?? '—')
        setDepartments(detail.departments ?? [])
        setManagers(detail.managers ?? [])
        setRoleOptions(detail.roles ?? [])
        setForm(mapDetailToForm(detail))
      })
      .catch((err) => {
        if (!cancelled) setError(err.message ?? 'Failed to load employee.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => { cancelled = true }
  }, [open, employeeId])

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')

    try {
      const result = await updateEmployee(employeeId, {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password.trim() || undefined,
        phone: form.phone.trim() || undefined,
        cnic: form.cnic.trim() || undefined,
        designation: form.designation.trim() || undefined,
        role: canChangeRole ? form.role : undefined,
        departmentId: form.departmentId ? Number(form.departmentId) : null,
        reportsToId: form.reportsToId ? Number(form.reportsToId) : null,
        dateOfBirth: form.dateOfBirth || null,
        dateOfJoining: form.dateOfJoining || null,
        attendanceMandatory: form.attendanceMandatory,
        basicSalary: Number(form.basicSalary) || 0,
        houseRentAllowance: Number(form.houseRentAllowance) || 0,
        medicalAllowance: Number(form.medicalAllowance) || 0,
        transportAllowance: Number(form.transportAllowance) || 0,
        otherAllowance: Number(form.otherAllowance) || 0,
        annualLeaveQuota: Number(form.annualLeaveQuota) || 0,
        sickLeaveQuota: Number(form.sickLeaveQuota) || 0,
        bankName: form.bankName.trim() || undefined,
        bankAccountNo: form.bankAccountNo.trim() || undefined,
        bankIban: form.bankIban.trim() || undefined,
        bankBranch: form.bankBranch.trim() || undefined,
        salaryEffectiveDate: form.salaryEffectiveDate || null,
        salaryChangeReason: form.salaryChangeReason.trim() || undefined,
      })
      onSaved?.(result?.message)
      onClose()
    } catch (err) {
      setError(err.message ?? 'Failed to save employee.')
    } finally {
      setSaving(false)
    }
  }

  if (!open) return null

  return (
    <AttendanceModal open={open} onClose={onClose} maxWidth={680}>
      <div className="emp-modal-header">
        <div className="emp-modal-title">Edit Employee</div>
        <button type="button" className="emp-modal-close" onClick={onClose} aria-label="Close">
          &times;
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="emp-modal-body">
          {loading && (
            <div className="employees-loading" style={{ padding: '24px 0' }}>
              <i className="fa-solid fa-spinner fa-spin" style={{ marginRight: 8 }} />
              Loading employee…
            </div>
          )}

          {!loading && error && !form.name && (
            <div className="employees-error">{error}</div>
          )}

          {!loading && form.name && (
            <>
              {error && <div className="emp-edit-error">{error}</div>}

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-name">Full Name</label>
                  <input
                    id="edit-name"
                    type="text"
                    className="form-control"
                    value={form.name}
                    onChange={(e) => updateField('name', e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-emp-id">Employee ID</label>
                  <input
                    id="edit-emp-id"
                    type="text"
                    className="form-control emp-id-readonly"
                    value={employeeIdDisplay}
                    readOnly
                  />
                  <div className="emp-id-hint">
                    <i className="fa-solid fa-lock" aria-hidden="true" />
                    {' '}
                    Auto-generated, cannot be changed
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-email">Email</label>
                  <input
                    id="edit-email"
                    type="email"
                    className="form-control"
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-password">
                    New Password
                    {' '}
                    <span className="text-muted">(leave blank to keep)</span>
                  </label>
                  <input
                    id="edit-password"
                    type="password"
                    className="form-control"
                    value={form.password}
                    onChange={(e) => updateField('password', e.target.value)}
                    placeholder="Leave blank to keep current"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-phone">Phone</label>
                  <input
                    id="edit-phone"
                    type="text"
                    className="form-control"
                    value={form.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-cnic">CNIC</label>
                  <input
                    id="edit-cnic"
                    type="text"
                    className="form-control"
                    value={form.cnic}
                    onChange={(e) => updateField('cnic', e.target.value)}
                    placeholder="XXXXX-XXXXXXX-X"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-designation">Designation</label>
                  <input
                    id="edit-designation"
                    type="text"
                    className="form-control"
                    value={form.designation}
                    onChange={(e) => updateField('designation', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-role">Role</label>
                  {canChangeRole ? (
                    <select
                      id="edit-role"
                      className="form-select"
                      value={form.role}
                      onChange={(e) => updateField('role', e.target.value)}
                    >
                      {displayRoles.map((role) => (
                        <option key={role.code} value={role.code}>{role.name}</option>
                      ))}
                    </select>
                  ) : (
                    <div className="form-control emp-role-readonly">
                      {getRoleLabel(form.role)}
                    </div>
                  )}
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-dept">Department</label>
                  <select
                    id="edit-dept"
                    className="form-select"
                    value={form.departmentId}
                    onChange={(e) => updateField('departmentId', e.target.value)}
                  >
                    <option value="">Select Department</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>{dept.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-reports-to">Reports To</label>
                  <select
                    id="edit-reports-to"
                    className="form-select"
                    value={form.reportsToId}
                    onChange={(e) => updateField('reportsToId', e.target.value)}
                  >
                    <option value="">No Manager</option>
                    {managers.map((mgr) => (
                      <option key={mgr.id} value={mgr.id}>
                        {mgr.name}
                        {mgr.employeeCode ? ` (${mgr.employeeCode})` : ''}
                        {mgr.designation ? ` — ${mgr.designation}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-dob">Date of Birth</label>
                  <input
                    id="edit-dob"
                    type="date"
                    className="form-control"
                    value={form.dateOfBirth}
                    onChange={(e) => updateField('dateOfBirth', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-doj">Date of Joining</label>
                  <input
                    id="edit-doj"
                    type="date"
                    className="form-control"
                    value={form.dateOfJoining}
                    onChange={(e) => updateField('dateOfJoining', e.target.value)}
                  />
                </div>
              </div>

              <div className="emp-att-mandatory-box">
                <label className="emp-checkbox-label">
                  <input
                    type="checkbox"
                    checked={form.attendanceMandatory}
                    onChange={(e) => updateField('attendanceMandatory', e.target.checked)}
                  />
                  <div>
                    <div className="emp-checkbox-title">Attendance Mandatory</div>
                    <div className="emp-checkbox-desc">
                      Uncheck for HR/Finance roles where daily attendance is not required but payroll should still be generated.
                    </div>
                  </div>
                </label>
              </div>

              <div className="emp-salary-section">
                <div className="emp-section-title">Salary Components</div>
                <div className="form-grid-3">
                  {[
                    ['basicSalary', 'Basic', 'edit-basic'],
                    ['houseRentAllowance', 'House Rent', 'edit-hra'],
                    ['medicalAllowance', 'Medical', 'edit-med'],
                    ['transportAllowance', 'Transport', 'edit-trans'],
                    ['otherAllowance', 'Other', 'edit-other'],
                  ].map(([field, label, id]) => (
                    <div key={field} className="form-group">
                      <label className="form-label" htmlFor={id}>{label}</label>
                      <input
                        id={id}
                        type="number"
                        className="form-control"
                        min="0"
                        value={form[field]}
                        onChange={(e) => updateField(field, e.target.value)}
                      />
                    </div>
                  ))}
                </div>

                <div className="emp-salary-change-box">
                  <div className="emp-salary-change-title">
                    <i className="fa-solid fa-clock-rotate-left" aria-hidden="true" />
                    {' '}
                    Salary Change Record
                  </div>
                  <div className="form-grid-2">
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label" htmlFor="salary-effective">Effective From Date</label>
                      <input
                        id="salary-effective"
                        type="date"
                        className="form-control"
                        value={form.salaryEffectiveDate}
                        onChange={(e) => updateField('salaryEffectiveDate', e.target.value)}
                      />
                    </div>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label" htmlFor="salary-reason">Reason for Change</label>
                      <input
                        id="salary-reason"
                        type="text"
                        className="form-control"
                        value={form.salaryChangeReason}
                        onChange={(e) => updateField('salaryChangeReason', e.target.value)}
                        placeholder="e.g. Annual increment, Promotion"
                      />
                    </div>
                  </div>
                  <div className="emp-salary-change-hint">
                    <i className="fa-solid fa-circle-info" aria-hidden="true" />
                    {' '}
                    Fill these fields only when changing salary. History is saved automatically.
                  </div>
                </div>
              </div>

              <div className="form-grid-2 mt-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-al">Annual Leave Quota</label>
                  <input
                    id="edit-al"
                    type="number"
                    className="form-control"
                    min="0"
                    value={form.annualLeaveQuota}
                    onChange={(e) => updateField('annualLeaveQuota', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-sl">Sick Leave Quota</label>
                  <input
                    id="edit-sl"
                    type="number"
                    className="form-control"
                    min="0"
                    value={form.sickLeaveQuota}
                    onChange={(e) => updateField('sickLeaveQuota', e.target.value)}
                  />
                </div>
              </div>

              <div className="emp-bank-section">
                <div className="emp-section-title">
                  <i className="fa-solid fa-building-columns" aria-hidden="true" />
                  {' '}
                  Bank Details
                </div>
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-bank-name">Bank Name</label>
                    <input
                      id="edit-bank-name"
                      type="text"
                      className="form-control"
                      value={form.bankName}
                      onChange={(e) => updateField('bankName', e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-bank-acct">Account Number</label>
                    <input
                      id="edit-bank-acct"
                      type="text"
                      className="form-control"
                      value={form.bankAccountNo}
                      onChange={(e) => updateField('bankAccountNo', e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-bank-iban">IBAN</label>
                    <input
                      id="edit-bank-iban"
                      type="text"
                      className="form-control"
                      value={form.bankIban}
                      onChange={(e) => updateField('bankIban', e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-bank-branch">Branch</label>
                    <input
                      id="edit-bank-branch"
                      type="text"
                      className="form-control"
                      value={form.bankBranch}
                      onChange={(e) => updateField('bankBranch', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {!loading && form.name && (
          <div className="emp-modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <i className="fa-solid fa-floppy-disk" aria-hidden="true" />
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        )}
      </form>
    </AttendanceModal>
  )
}
