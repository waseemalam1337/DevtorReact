import { useCallback, useEffect, useMemo, useState } from 'react'
import Toast from '../components/Toast'
import {
  addPayrollIncentive,
  deletePayrollIncentive,
  downloadPayrollCsv,
  fetchPayrollPage,
  generatePayroll,
  markAllPayrollPaid,
  markPayrollPaid,
  updatePayrollIncentive,
} from '../services/payrollApi'
import { openPayslipPrint } from '../services/myPayslipApi'
import { formatMoney } from '../utils/formatters'
import { hasRole } from '../utils/roles'
import { canViewPage } from '../utils/permissions'
import '../styles/payroll-page.css'
import '../styles/dashboard.css'
import '../styles/time-requests-admin-page.css'
import '../styles/company-settings-page.css'

const MONTHS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
]

const STATUS_BADGE = {
  generated: 'badge-amber',
  paid: 'badge-green',
  draft: 'badge-gray',
}

function getPeriodFromQuery() {
  const params = new URLSearchParams(window.location.search)
  const month = Number(params.get('month'))
  const year = Number(params.get('year'))
  const now = new Date()
  return {
    month: month >= 1 && month <= 12 ? month : now.getMonth() + 1,
    year: year >= 2000 && year <= 2100 ? year : now.getFullYear(),
  }
}

function syncPeriodQuery(month, year) {
  const url = new URL(window.location.href)
  url.searchParams.set('month', String(month))
  url.searchParams.set('year', String(year))
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}`)
}

function formatDisplayDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function Modal({ open, onClose, title, headerVariant, children, footer, wide }) {
  if (!open) return null
  return (
    <div className="tr-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`tr-modal ${wide ? 'wide' : ''}`} style={wide ? { maxWidth: 620 } : undefined} onClick={(e) => e.stopPropagation()}>
        {headerVariant === 'incentive' ? (
          <div className="incentive-modal-header">
            <div>{title}</div>
            <button type="button" onClick={onClose} aria-label="Close">&times;</button>
          </div>
        ) : (
          <div className={`tr-modal-header ${headerVariant || ''}`} style={!headerVariant ? { background: 'var(--primary)', color: '#fff' } : undefined}>
            <div className="tr-modal-header-row">
              <div className="tr-modal-title">{title}</div>
              <button type="button" className="tr-modal-close" onClick={onClose} aria-label="Close">&times;</button>
            </div>
          </div>
        )}
        {children}
        {footer}
      </div>
    </div>
  )
}

export default function PayrollPage({ user }) {
  const canAccess = canViewPage(user, 'payroll')
  const initialPeriod = getPeriodFromQuery()
  const [month, setMonth] = useState(initialPeriod.month)
  const [year, setYear] = useState(initialPeriod.year)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [saving, setSaving] = useState(false)

  const [showGenerate, setShowGenerate] = useState(false)
  const [showIncentive, setShowIncentive] = useState(false)
  const [editIncentive, setEditIncentive] = useState(null)
  const [selectedEmpIds, setSelectedEmpIds] = useState(new Set())
  const [regenReason, setRegenReason] = useState('')

  const [incentiveForm, setIncentiveForm] = useState({
    amount: '',
    note: '',
    isTaxable: false,
    applyToAll: false,
  })
  const [incentiveEmpIds, setIncentiveEmpIds] = useState(new Set())

  const yearOptions = useMemo(() => {
    const current = new Date().getFullYear()
    return Array.from({ length: 6 }, (_, i) => current - i)
  }, [])

  const load = useCallback(async (m, y) => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchPayrollPage({ month: m, year: y })
      setData(result)
    } catch (err) {
      setError(err.message || 'Failed to load payroll.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!canAccess) return
    const period = getPeriodFromQuery()
    setMonth(period.month)
    setYear(period.year)
    load(period.month, period.year)
  }, [canAccess, load])

  function showToast(message, type = 'success') {
    setToast({ message, type })
  }

  function handleLoadPeriod(e) {
    e.preventDefault()
    syncPeriodQuery(month, year)
    load(month, year)
  }

  function openGenerateModal() {
    const preselected = new Set(
      (data?.employees ?? []).filter((e) => e.hasPayroll).map((e) => e.id),
    )
    setSelectedEmpIds(preselected)
    setRegenReason('')
    setShowGenerate(true)
  }

  const hasPaidSelected = useMemo(() => {
    if (!data?.employees) return false
    return [...selectedEmpIds].some((id) => data.employees.find((e) => e.id === id)?.isPaid)
  }, [selectedEmpIds, data?.employees])

  async function handleGenerate(e) {
    e.preventDefault()
    if (hasPaidSelected && !regenReason.trim()) {
      showToast('Reason is required before regenerating a paid payroll.', 'error')
      return
    }
    if (selectedEmpIds.size === 0) {
      showToast('Select at least one employee.', 'error')
      return
    }

    setSaving(true)
    try {
      const result = await generatePayroll({
        month,
        year,
        employeeIds: [...selectedEmpIds],
        regenReason: regenReason.trim() || null,
      })
      showToast(result.message)
      setShowGenerate(false)
      await load(month, year)
    } catch (err) {
      showToast(err.message || 'Failed to generate payroll.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleMarkPaid(id) {
    if (!window.confirm('Mark as paid?')) return
    try {
      const result = await markPayrollPaid(id)
      showToast(result.message)
      await load(month, year)
    } catch (err) {
      showToast(err.message || 'Failed to mark as paid.', 'error')
    }
  }

  async function handleMarkAllPaid() {
    const pending = data?.summary?.countPending ?? 0
    if (!window.confirm(`Mark ALL ${pending} pending payrolls as paid for ${data?.periodLabel}?`)) return
    try {
      const result = await markAllPayrollPaid(month, year)
      showToast(result.message)
      await load(month, year)
    } catch (err) {
      showToast(err.message || 'Failed to mark all as paid.', 'error')
    }
  }

  async function handleExport() {
    try {
      await downloadPayrollCsv(month, year)
    } catch (err) {
      showToast(err.message || 'Failed to export payroll.', 'error')
    }
  }

  async function handleAddIncentive(e) {
    e.preventDefault()
    const amount = Number(incentiveForm.amount)
    if (!amount || amount <= 0) {
      showToast('Incentive amount must be greater than zero.', 'error')
      return
    }

    setSaving(true)
    try {
      const result = await addPayrollIncentive({
        month,
        year,
        amount,
        note: incentiveForm.note || null,
        isTaxable: incentiveForm.isTaxable,
        applyToAll: incentiveForm.applyToAll,
        employeeIds: incentiveForm.applyToAll ? [] : [...incentiveEmpIds],
      })
      showToast(result.message)
      setShowIncentive(false)
      setIncentiveForm({ amount: '', note: '', isTaxable: false, applyToAll: false })
      setIncentiveEmpIds(new Set())
      await load(month, year)
    } catch (err) {
      showToast(err.message || 'Failed to add incentive.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleUpdateIncentive(e) {
    e.preventDefault()
    if (!editIncentive) return
    const amount = Number(editIncentive.amount)
    if (!amount || amount <= 0) {
      showToast('Amount must be greater than zero.', 'error')
      return
    }

    setSaving(true)
    try {
      const result = await updatePayrollIncentive(editIncentive.id, {
        month,
        year,
        amount,
        note: editIncentive.note || null,
        isTaxable: editIncentive.isTaxable,
      })
      showToast(result.message)
      setEditIncentive(null)
      await load(month, year)
    } catch (err) {
      showToast(err.message || 'Failed to update incentive.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteIncentive(id) {
    if (!window.confirm('Remove this incentive? Net salary will be adjusted.')) return
    try {
      const result = await deletePayrollIncentive(id, month, year)
      showToast(result.message, 'warning')
      await load(month, year)
    } catch (err) {
      showToast(err.message || 'Failed to remove incentive.', 'error')
    }
  }

  if (!canAccess) {
    return <div className="card" style={{ padding: 24 }}><p>You do not have permission to view payroll.</p></div>
  }

  if (loading && !data) {
    return <div className="card" style={{ padding: 24 }}>Loading payroll...</div>
  }

  if (error && !data) {
    return <div className="card" style={{ padding: 24 }}><p>{error}</p></div>
  }

  const summary = data?.summary ?? {}
  const payrolls = data?.payrolls ?? []
  const employees = data?.employees ?? []
  const incentives = data?.incentives ?? []
  const totalIncentiveAmount = incentives.reduce((sum, i) => sum + i.amount, 0)

  return (
    <div className="payroll-page company-settings-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="stats-grid mb-3" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
        <div className="stat-card">
          <div className="stat-icon blue"><i className="fa-solid fa-users" /></div>
          <div className="stat-label">Total Records</div>
          <div className="stat-value">{summary.totalRecords ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><i className="fa-solid fa-money-bill-wave" /></div>
          <div className="stat-label">Gross Payable</div>
          <div className="stat-value" style={{ fontSize: 17 }}>{formatMoney(summary.totalGross)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon amber"><i className="fa-solid fa-landmark" /></div>
          <div className="stat-label">Total Tax</div>
          <div className="stat-value" style={{ fontSize: 17 }}>{formatMoney(summary.totalTax)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon teal"><i className="fa-solid fa-hand-holding-dollar" /></div>
          <div className="stat-label">Net Payable</div>
          <div className="stat-value" style={{ fontSize: 17 }}>{formatMoney(summary.totalNet)}</div>
        </div>
        <div className="stat-card">
          <div className={`stat-icon ${summary.countPending > 0 ? 'amber' : 'green'}`}>
            <i className={`fa-solid fa-${summary.countPending > 0 ? 'clock' : 'circle-check'}`} />
          </div>
          <div className="stat-label">Paid / Pending</div>
          <div className="stat-value">{summary.countPaid ?? 0} / {summary.countPending ?? 0}</div>
        </div>
      </div>

      <div className="section-header mb-3">
        <form className="period-form" onSubmit={handleLoadPeriod}>
          <label style={{ fontWeight: 500, fontSize: 13.5 }}>Period:</label>
          <select className="form-select" style={{ width: 'auto' }} value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {MONTHS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
          <select className="form-select" style={{ width: 'auto' }} value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {yearOptions.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <button type="submit" className="btn btn-outline"><i className="fa-solid fa-filter" /> Load</button>
        </form>
        <div className="header-actions">
          {payrolls.length > 0 && data?.canExport && (
            <button type="button" className="btn btn-outline" onClick={handleExport}>
              <i className="fa-solid fa-file-csv" /> Export CSV
            </button>
          )}
          {payrolls.length > 0 && data?.canMarkPaid && summary.countPending > 0 && (
            <button type="button" className="btn btn-success" onClick={handleMarkAllPaid}>
              <i className="fa-solid fa-check-double" /> Mark All Paid ({summary.countPending})
            </button>
          )}
          {data?.canGenerate && (
            <>
              <button type="button" className="btn btn-outline" style={{ color: '#059669', borderColor: '#059669' }} onClick={() => setShowIncentive(true)}>
                <i className="fa-solid fa-gift" /> Add Incentive
              </button>
              <button type="button" className="btn btn-primary" onClick={openGenerateModal}>
                <i className="fa-solid fa-gears" /> Generate Payroll
              </button>
            </>
          )}
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="card-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="card-title">Payroll — {data?.periodLabel}</div>
          {payrolls.length > 0 && (
            <div style={{ fontSize: 12, color: 'var(--gray-400)' }}>
              {payrolls.length} records · Net: {formatMoney(summary.totalNet)}
            </div>
          )}
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Bank Account</th>
                <th>Gross</th>
                <th>Days</th>
                <th>Deductions</th>
                <th>Net Salary</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {payrolls.map((row) => (
                <tr key={row.id}>
                  <td>
                    <div style={{ fontWeight: 500 }}>{row.employeeName}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--gray-400)' }}>
                      {row.employeeCode && <span style={{ color: 'var(--primary)', fontWeight: 600 }}>{row.employeeCode}</span>}
                      {row.employeeCode && row.departmentName ? ' · ' : ''}
                      {row.departmentName || ''}
                    </div>
                  </td>
                  <td className="bank-cell">
                    {row.bankAccountNo ? (
                      <>
                        <div>{row.bankName || ''}</div>
                        <div className="bank-mono">{row.bankAccountNo}</div>
                        {row.bankIban && <div className="bank-mono" style={{ color: 'var(--gray-400)' }}>{row.bankIban}</div>}
                      </>
                    ) : <span className="text-muted text-sm">Not set</span>}
                  </td>
                  <td>{formatMoney(row.grossSalary)}</td>
                  <td>
                    <div className="payroll-days">
                      <span className="badge badge-green">{row.presentDays}P</span>
                      <span className="badge badge-red">{row.absentDays}A</span>
                      <span className="badge badge-blue">{row.leaveDays}L</span>
                      {row.tardyCount > 0 && <span className="badge badge-amber" title="Tardy">{row.tardyCount}T</span>}
                      {row.leaveEarlyCount > 0 && <span className="badge" style={{ background: '#dbeafe', color: '#1e40af' }} title="Leave Early">{row.leaveEarlyCount}LE</span>}
                    </div>
                  </td>
                  <td className="deduction-lines">
                    {row.deductionAbsent > 0 && <div className="deduct">Absent: −{formatMoney(row.deductionAbsent)}</div>}
                    {row.deductionTardy > 0 && <div className="deduct">Tardy({row.tardyCount}×): −{formatMoney(row.deductionTardy)}</div>}
                    {row.deductionLeaveEarly > 0 && <div className="deduct">Leave Early({row.leaveEarlyCount}×): −{formatMoney(row.deductionLeaveEarly)}</div>}
                    {row.incomeTax > 0 ? <div className="tax">Tax: −{formatMoney(row.incomeTax)}</div> : <div style={{ color: 'var(--gray-400)' }}>Tax: Exempt</div>}
                    {row.providentFund > 0 && <div className="tax">PF: −{formatMoney(row.providentFund)}</div>}
                    {row.incentiveAmount > 0 && <div className="incentive" title={row.incentiveNote || ''}>Incentive: +{formatMoney(row.incentiveAmount)}</div>}
                  </td>
                  <td><strong className="net-salary">{formatMoney(row.netSalary)}</strong></td>
                  <td>
                    <span className={`badge ${STATUS_BADGE[row.status] ?? 'badge-gray'}`}>
                      {row.status.charAt(0).toUpperCase() + row.status.slice(1)}
                    </span>
                    {row.paymentDate && <div style={{ fontSize: 11, color: 'var(--gray-400)', marginTop: 2 }}>{formatDisplayDate(row.paymentDate)}</div>}
                  </td>
                  <td>
                    <div className="emp-actions">
                      {data?.canViewPayslip && (
                        <button
                          type="button"
                          className="btn btn-outline btn-xs"
                          onClick={() => openPayslipPrint(row.id)}
                          title="View Payslip"
                        >
                          <i className="fa-solid fa-file-invoice-dollar" />
                        </button>
                      )}
                      {row.status !== 'paid' && data?.canMarkPaid && (
                        <button type="button" className="btn btn-success btn-xs" onClick={() => handleMarkPaid(row.id)} title="Mark Paid">
                          <i className="fa-solid fa-check" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {payrolls.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)' }}>
                    <i className="fa-solid fa-money-check-dollar" style={{ fontSize: 32, display: 'block', marginBottom: 10 }} />
                    No payroll generated for {data?.periodLabel}. Click &quot;Generate Payroll&quot; to begin.
                  </td>
                </tr>
              )}
            </tbody>
            {payrolls.length > 1 && (
              <tfoot>
                <tr className="tfoot-totals">
                  <td colSpan={2}>Totals ({payrolls.length} employees)</td>
                  <td>{formatMoney(summary.totalGross)}</td>
                  <td />
                  <td style={{ fontSize: 12.5 }}>
                    <div className="tax">Tax: −{formatMoney(summary.totalTax)}</div>
                    <div className="tax">PF: −{formatMoney(summary.totalPf)}</div>
                  </td>
                  <td style={{ color: 'var(--primary)' }}>{formatMoney(summary.totalNet)}</td>
                  <td colSpan={2}>
                    <span className="badge badge-green">{summary.countPaid} paid</span>
                    {summary.countPending > 0 && <span className="badge badge-amber" style={{ marginLeft: 6 }}>{summary.countPending} pending</span>}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {incentives.length > 0 && (
        <div className="card" style={{ padding: 0, overflow: 'hidden', marginTop: 20 }}>
          <div className="card-header" style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="card-title">Incentives / Bonuses — {data?.periodLabel}</div>
            <span style={{ fontSize: 12, color: 'var(--gray-400)' }}>
              {incentives.length} entries · Total: {formatMoney(totalIncentiveAmount)}
            </span>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Employee</th><th>Amount</th><th>Note / Reason</th><th>Added</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {incentives.map((inc) => (
                  <tr key={inc.id}>
                    <td style={{ fontWeight: 500 }}>
                      {inc.userId ? inc.employeeLabel : <span style={{ color: 'var(--primary)' }}>All Employees</span>}
                    </td>
                    <td style={{ fontFamily: 'var(--mono)', fontWeight: 600, color: 'var(--success)' }}>+{formatMoney(inc.amount)}</td>
                    <td style={{ color: 'var(--gray-600)', fontSize: 13 }}>{inc.note || '—'}</td>
                    <td style={{ fontSize: 12, color: 'var(--gray-400)' }}>{formatDisplayDate(inc.createdAt)}</td>
                    <td>
                      {data?.canGenerate && (
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button type="button" className="btn btn-outline btn-xs" onClick={() => setEditIncentive({ ...inc, amount: String(inc.amount) })}>
                            <i className="fa-solid fa-pen" />
                          </button>
                          <button type="button" className="btn btn-danger btn-xs" onClick={() => handleDeleteIncentive(inc.id)}>
                            <i className="fa-solid fa-trash" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={showGenerate}
        onClose={() => setShowGenerate(false)}
        wide
        title={`Generate Payroll — ${data?.periodLabel}`}
        footer={(
          <div className="tr-modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setShowGenerate(false)}>Cancel</button>
            <button type="submit" form="generate-payroll-form" className="btn btn-primary" disabled={saving}>
              <i className="fa-solid fa-gears" /> {saving ? 'Generating...' : 'Generate Selected'}
            </button>
          </div>
        )}
      >
        <form id="generate-payroll-form" onSubmit={handleGenerate}>
          <div className="tr-modal-body">
            <p style={{ fontSize: 13, color: 'var(--gray-600)', marginBottom: 14 }}>
              Select employees to generate payroll for. Income tax uses Pakistan FBR slabs.
              Employees with attendance not mandatory will have full working days credited automatically.
            </p>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedEmpIds(new Set(employees.map((e) => e.id)))}>Select All</button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedEmpIds(new Set())}>Deselect All</button>
            </div>
            <div className="emp-select-list">
              {employees.map((emp) => (
                <label key={emp.id} className="emp-select-row">
                  <input
                    type="checkbox"
                    checked={selectedEmpIds.has(emp.id)}
                    onChange={(e) => {
                      setSelectedEmpIds((prev) => {
                        const next = new Set(prev)
                        if (e.target.checked) next.add(emp.id)
                        else next.delete(emp.id)
                        return next
                      })
                    }}
                    style={{ width: 16, height: 16, flexShrink: 0 }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 500, fontSize: 13.5 }}>{emp.name}</div>
                    <div className="emp-select-meta">
                      {emp.departmentName || 'No Dept'}
                      {!emp.attendanceMandatory && <span style={{ color: 'var(--primary)', fontSize: 11, marginLeft: 4 }}>· Attendance not required</span>}
                    </div>
                  </div>
                  <div className="emp-select-side">
                    {emp.isPaid && <span className="badge badge-green"><i className="fa-solid fa-check" /> Paid</span>}
                    {!emp.isPaid && emp.hasPayroll && <span className="badge badge-amber">Generated</span>}
                    <span style={{ fontSize: 12, color: 'var(--gray-500)' }}>{formatMoney(emp.basicSalary)}</span>
                  </div>
                </label>
              ))}
            </div>
            <div className="info-box">
              <i className="fa-solid fa-circle-info" style={{ marginRight: 4 }} />
              Generating for already-generated records will recalculate them. Attendance data for this month is used for absent deductions.
            </div>
            {hasPaidSelected && (
              <div className="regen-warning">
                <i className="fa-solid fa-triangle-exclamation" /> One or more selected employees have a PAID payroll. Please provide a reason for regeneration.
                <input
                  type="text"
                  className="form-control"
                  style={{ marginTop: 8, fontSize: 13 }}
                  value={regenReason}
                  onChange={(e) => setRegenReason(e.target.value)}
                  placeholder="e.g. Salary correction, attendance adjustment..."
                />
              </div>
            )}
          </div>
        </form>
      </Modal>

      <Modal
        open={showIncentive}
        onClose={() => setShowIncentive(false)}
        wide
        headerVariant="incentive"
        title={`Add Incentive / Bonus — ${data?.periodLabel}`}
        footer={(
          <div className="tr-modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setShowIncentive(false)}>Cancel</button>
            <button type="submit" form="add-incentive-form" className="btn btn-success" disabled={saving}>
              <i className="fa-solid fa-gift" /> Add Incentive
            </button>
          </div>
        )}
      >
        <form id="add-incentive-form" onSubmit={handleAddIncentive}>
          <div className="tr-modal-body">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
              <div className="form-group">
                <label className="form-label">Amount (PKR) <span className="req">*</span></label>
                <input type="number" className="form-control" min="1" step="0.01" required value={incentiveForm.amount} onChange={(e) => setIncentiveForm((p) => ({ ...p, amount: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Reason / Note</label>
                <input type="text" className="form-control" value={incentiveForm.note} onChange={(e) => setIncentiveForm((p) => ({ ...p, note: e.target.value }))} placeholder="e.g. Eid Bonus" />
              </div>
            </div>
            <label className="taxable-box" style={{ marginBottom: 14 }}>
              <input type="checkbox" checked={incentiveForm.isTaxable} onChange={(e) => setIncentiveForm((p) => ({ ...p, isTaxable: e.target.checked }))} />
              <div>
                <div style={{ fontWeight: 600 }}>This incentive is taxable</div>
                <div style={{ fontSize: 12, color: 'var(--gray-400)', marginTop: 2 }}>If checked, income tax will be recalculated to include this amount.</div>
              </div>
            </label>
            <label className="taxable-box" style={{ marginBottom: 14 }}>
              <input
                type="checkbox"
                checked={incentiveForm.applyToAll}
                onChange={(e) => {
                  setIncentiveForm((p) => ({ ...p, applyToAll: e.target.checked }))
                  if (e.target.checked) setIncentiveEmpIds(new Set())
                }}
              />
              <div style={{ fontWeight: 500 }}>Apply to <strong>all employees</strong> this month</div>
            </label>
            {!incentiveForm.applyToAll && (
              <div className="incentive-emp-list">
                <div className="incentive-emp-toolbar">
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setIncentiveEmpIds(new Set(employees.map((e) => e.id)))}>Select All</button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setIncentiveEmpIds(new Set())}>None</button>
                </div>
                {employees.map((emp) => (
                  <label key={emp.id} className="emp-select-row">
                    <input
                      type="checkbox"
                      checked={incentiveEmpIds.has(emp.id)}
                      onChange={(e) => {
                        setIncentiveEmpIds((prev) => {
                          const next = new Set(prev)
                          if (e.target.checked) next.add(emp.id)
                          else next.delete(emp.id)
                          return next
                        })
                      }}
                      style={{ width: 15, height: 15 }}
                    />
                    <div>
                      <div style={{ fontWeight: 500, fontSize: 13 }}>{emp.name}</div>
                      <div className="emp-select-meta">{emp.employeeCode || ''} · {emp.departmentName || ''} · {formatMoney(emp.basicSalary)}</div>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>
        </form>
      </Modal>

      <Modal
        open={!!editIncentive}
        onClose={() => setEditIncentive(null)}
        title="Edit Incentive"
        footer={(
          <div className="tr-modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setEditIncentive(null)}>Cancel</button>
            <button type="submit" form="edit-incentive-form" className="btn btn-primary" disabled={saving}>
              <i className="fa-solid fa-floppy-disk" /> Update Incentive
            </button>
          </div>
        )}
      >
        {editIncentive && (
          <form id="edit-incentive-form" onSubmit={handleUpdateIncentive}>
            <div className="tr-modal-body">
              <div style={{ background: 'var(--gray-50)', borderRadius: 'var(--radius)', padding: '10px 14px', marginBottom: 14, fontSize: 13 }}>
                Employee: <strong>{editIncentive.employeeLabel}</strong>
              </div>
              <div className="form-group">
                <label className="form-label">Amount (PKR) <span className="req">*</span></label>
                <input type="number" className="form-control" min="1" step="0.01" required value={editIncentive.amount} onChange={(e) => setEditIncentive((p) => ({ ...p, amount: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Note / Reason</label>
                <input type="text" className="form-control" value={editIncentive.note || ''} onChange={(e) => setEditIncentive((p) => ({ ...p, note: e.target.value }))} />
              </div>
              <label className="taxable-box">
                <input type="checkbox" checked={editIncentive.isTaxable} onChange={(e) => setEditIncentive((p) => ({ ...p, isTaxable: e.target.checked }))} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>This incentive is taxable</div>
                  <div style={{ fontSize: 12, color: 'var(--gray-400)', marginTop: 2 }}>If checked, income tax will be recalculated to include this amount.</div>
                </div>
              </label>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
