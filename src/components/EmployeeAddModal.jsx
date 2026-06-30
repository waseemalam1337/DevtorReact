import { useEffect, useMemo, useState } from 'react'
import AttendanceModal from './AttendanceModal'
import { createEmployee, fetchEmployeeFormData } from '../services/employeesApi'
import { formatMoney } from '../utils/formatters'
import { getSalaryPreview } from '../utils/salaryPreview'
import { hasRole } from '../utils/roles'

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
    companyId: '',
    dateOfBirth: '',
    dateOfJoining: todayInput(),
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
  }
}

export default function EmployeeAddModal({
  open,
  user,
  onClose,
  onCreated,
  initialCompanyId = null,
}) {
  const [form, setForm] = useState(emptyForm)
  const [departments, setDepartments] = useState([])
  const [companies, setCompanies] = useState([])
  const [managers, setManagers] = useState([])
  const [roleOptions, setRoleOptions] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const canChangeRole = hasRole(user.role, 'superadmin', 'companyadmin')
  const isSuperAdmin = hasRole(user.role, 'superadmin')

  const salaryPreview = useMemo(
    () => getSalaryPreview(form),
    [form.basicSalary, form.houseRentAllowance, form.medicalAllowance, form.transportAllowance, form.otherAllowance],
  )

  useEffect(() => {
    if (!open) return

    let cancelled = false
    setLoading(true)
    setError('')
    const companyIdForFetch = initialCompanyId ? Number(initialCompanyId) : undefined

    if (initialCompanyId) {
      setForm({ ...emptyForm(), companyId: String(initialCompanyId) })
    } else {
      setForm(emptyForm())
    }

    fetchEmployeeFormData(companyIdForFetch)
      .then((data) => {
        if (cancelled) return
        setDepartments(data.departments ?? [])
        setCompanies(data.companies ?? [])
        setManagers(data.managers ?? [])
        setRoleOptions(data.roles ?? [])
        if (!initialCompanyId && data.companies?.length === 1) {
          setForm((prev) => ({ ...prev, companyId: String(data.companies[0].id) }))
        }
        if (initialCompanyId) {
          setForm((prev) => ({ ...prev, companyId: String(initialCompanyId) }))
        }
        if (data.roles?.length) {
          setForm((prev) => ({ ...prev, role: data.roles[0].code }))
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message ?? 'Failed to load form data.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => { cancelled = true }
  }, [open, initialCompanyId])

  useEffect(() => {
    if (!open || !isSuperAdmin || !form.companyId) return

    let cancelled = false
    fetchEmployeeFormData(Number(form.companyId))
      .then((data) => {
        if (cancelled) return
        setManagers(data.managers ?? [])
        setForm((prev) => ({ ...prev, reportsToId: '' }))
      })
      .catch(() => {
        if (!cancelled) setManagers([])
      })

    return () => { cancelled = true }
  }, [open, isSuperAdmin, form.companyId])

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')

    try {
      const result = await createEmployee({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password.trim() || 'password',
        phone: form.phone.trim() || undefined,
        cnic: form.cnic.trim() || undefined,
        designation: form.designation.trim() || undefined,
        role: canChangeRole ? form.role : 'employee',
        departmentId: form.departmentId ? Number(form.departmentId) : null,
        reportsToId: form.reportsToId ? Number(form.reportsToId) : null,
        companyId: isSuperAdmin && form.companyId ? Number(form.companyId) : undefined,
        dateOfBirth: form.dateOfBirth || null,
        dateOfJoining: form.dateOfJoining || todayInput(),
        attendanceMandatory: form.attendanceMandatory,
        basicSalary: Number(form.basicSalary) || 0,
        houseRentAllowance: Number(form.houseRentAllowance) || 0,
        medicalAllowance: Number(form.medicalAllowance) || 0,
        transportAllowance: Number(form.transportAllowance) || 0,
        otherAllowance: Number(form.otherAllowance) || 0,
        annualLeaveQuota: Number(form.annualLeaveQuota) || 21,
        sickLeaveQuota: Number(form.sickLeaveQuota) || 10,
        bankName: form.bankName.trim() || undefined,
        bankAccountNo: form.bankAccountNo.trim() || undefined,
        bankIban: form.bankIban.trim() || undefined,
        bankBranch: form.bankBranch.trim() || undefined,
      })
      onCreated?.(result.message)
      onClose()
    } catch (err) {
      setError(err.message ?? 'Failed to add employee.')
    } finally {
      setSaving(false)
    }
  }

  if (!open) return null

  return (
    <AttendanceModal open={open} onClose={onClose} maxWidth={680}>
      <div className="emp-modal-header">
        <div className="emp-modal-title">Add New Employee</div>
        <button type="button" className="emp-modal-close" onClick={onClose} aria-label="Close">
          &times;
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="emp-modal-body">
          {loading && (
            <div className="employees-loading" style={{ padding: '24px 0' }}>
              <i className="fa-solid fa-spinner fa-spin" style={{ marginRight: 8 }} />
              Loading form…
            </div>
          )}

          {!loading && (
            <>
              {error && <div className="emp-edit-error">{error}</div>}

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="add-name">
                    Full Name <span className="req">*</span>
                  </label>
                  <input
                    id="add-name"
                    type="text"
                    className="form-control"
                    value={form.name}
                    onChange={(e) => updateField('name', e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="add-email">
                    Email <span className="req">*</span>
                  </label>
                  <input
                    id="add-email"
                    type="email"
                    className="form-control"
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="add-password">
                    Password <span className="req">*</span>
                  </label>
                  <input
                    id="add-password"
                    type="password"
                    className="form-control"
                    value={form.password}
                    onChange={(e) => updateField('password', e.target.value)}
                    placeholder="Min 6 characters"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="add-phone">Phone</label>
                  <input
                    id="add-phone"
                    type="text"
                    className="form-control"
                    value={form.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="add-cnic">CNIC</label>
                  <input
                    id="add-cnic"
                    type="text"
                    className="form-control"
                    value={form.cnic}
                    onChange={(e) => updateField('cnic', e.target.value)}
                    placeholder="XXXXX-XXXXXXX-X"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="add-designation">Designation</label>
                  <input
                    id="add-designation"
                    type="text"
                    className="form-control"
                    value={form.designation}
                    onChange={(e) => updateField('designation', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="add-role">Role</label>
                  <select
                    id="add-role"
                    className="form-select"
                    value={form.role}
                    onChange={(e) => updateField('role', e.target.value)}
                    disabled={!canChangeRole}
                  >
                    {(roleOptions.length ? roleOptions : [{ code: 'employee', name: 'Employee' }]).map((role) => (
                      <option key={role.code} value={role.code}>{role.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="add-dept">Department</label>
                  <select
                    id="add-dept"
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
                  <label className="form-label" htmlFor="add-reports-to">Reports To</label>
                  <select
                    id="add-reports-to"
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
                {isSuperAdmin && (
                  <div className="form-group">
                    <label className="form-label" htmlFor="add-company">Company</label>
                    <select
                      id="add-company"
                      className="form-select"
                      value={form.companyId}
                      onChange={(e) => updateField('companyId', e.target.value)}
                      required
                    >
                      <option value="">Select Company</option>
                      {companies.map((company) => (
                        <option key={company.id} value={company.id}>{company.name}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label" htmlFor="add-dob">Date of Birth</label>
                  <input
                    id="add-dob"
                    type="date"
                    className="form-control"
                    value={form.dateOfBirth}
                    onChange={(e) => updateField('dateOfBirth', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="add-doj">Date of Joining</label>
                  <input
                    id="add-doj"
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
                      Uncheck for roles like HR/Finance where attendance is not required. They will still appear in payroll.
                    </div>
                  </div>
                </label>
              </div>

              <div className="emp-salary-section">
                <div className="emp-section-title">Salary Components (Monthly PKR)</div>
                <div className="form-grid-3">
                  {[
                    ['basicSalary', 'Basic Salary', 'add-basic'],
                    ['houseRentAllowance', 'House Rent', 'add-hra'],
                    ['medicalAllowance', 'Medical', 'add-med'],
                    ['transportAllowance', 'Transport', 'add-trans'],
                    ['otherAllowance', 'Other', 'add-other'],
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
                <div className="emp-salary-preview-row">
                  <span>Gross: <strong>{formatMoney(salaryPreview.gross)}</strong></span>
                  <span>Tax/mo: <strong>{formatMoney(salaryPreview.taxMon)}</strong></span>
                  <span>PF (5%): <strong>{formatMoney(salaryPreview.pf)}</strong></span>
                  <span>
                    Net:
                    {' '}
                    <strong className="emp-salary-preview-net">{formatMoney(salaryPreview.net)}</strong>
                  </span>
                </div>
              </div>

              <div className="form-grid-2 mt-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="add-al">Annual Leave Quota (days)</label>
                  <input
                    id="add-al"
                    type="number"
                    className="form-control"
                    min="0"
                    value={form.annualLeaveQuota}
                    onChange={(e) => updateField('annualLeaveQuota', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="add-sl">Sick Leave Quota (days)</label>
                  <input
                    id="add-sl"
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
                    <label className="form-label" htmlFor="add-bank-name">Bank Name</label>
                    <input
                      id="add-bank-name"
                      type="text"
                      className="form-control"
                      value={form.bankName}
                      onChange={(e) => updateField('bankName', e.target.value)}
                      placeholder="e.g. HBL, UBL, MCB"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="add-bank-acct">Account Number</label>
                    <input
                      id="add-bank-acct"
                      type="text"
                      className="form-control"
                      value={form.bankAccountNo}
                      onChange={(e) => updateField('bankAccountNo', e.target.value)}
                      placeholder="Account number"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="add-bank-iban">IBAN</label>
                    <input
                      id="add-bank-iban"
                      type="text"
                      className="form-control"
                      value={form.bankIban}
                      onChange={(e) => updateField('bankIban', e.target.value)}
                      placeholder="PK00XXXX0000000000000000"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="add-bank-branch">Branch</label>
                    <input
                      id="add-bank-branch"
                      type="text"
                      className="form-control"
                      value={form.bankBranch}
                      onChange={(e) => updateField('bankBranch', e.target.value)}
                      placeholder="Branch name / code"
                    />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {!loading && (
          <div className="emp-modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <i className="fa-solid fa-user-plus" aria-hidden="true" />
              {saving ? 'Adding…' : 'Add Employee'}
            </button>
          </div>
        )}
      </form>
    </AttendanceModal>
  )
}
