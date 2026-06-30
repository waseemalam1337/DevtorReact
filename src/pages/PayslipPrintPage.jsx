import { useCallback, useEffect, useState } from 'react'
import { getUploadUrl } from '../config/api'
import { fetchPayslipDetail } from '../services/myPayslipApi'
import { formatDate, formatMoney } from '../utils/formatters'
import '../styles/payslip-print-page.css'

function PayslipRow({ label, value, deduct = false, sub }) {
  if (value === null || value === undefined || value <= 0) return null
  return (
    <div className="ps-row">
      <span className="label">
        {label}
        {sub && <><br /><small style={{ color: 'var(--gray-400)' }}>{sub}</small></>}
      </span>
      <span className={deduct ? 'deduct' : 'amount'}>
        {deduct ? `− ${formatMoney(value)}` : formatMoney(value)}
      </span>
    </div>
  )
}

export default function PayslipPrintPage({ payrollId }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!payrollId) return
    setLoading(true)
    setError('')
    try {
      const result = await fetchPayslipDetail(payrollId)
      setData(result)
    } catch (err) {
      setError(err.message || 'Failed to load payslip.')
    } finally {
      setLoading(false)
    }
  }, [payrollId])

  useEffect(() => {
    load()
  }, [load])

  if (loading) {
    return <div className="payslip-print-page"><div style={{ padding: 40, textAlign: 'center' }}>Loading payslip...</div></div>
  }

  if (error || !data) {
    return <div className="payslip-print-page"><div style={{ padding: 40, textAlign: 'center' }}>{error || 'Payslip not found.'}</div></div>
  }

  const logoUrl = data.company.logo ? getUploadUrl(data.company.logo) : null
  const amounts = data.amounts
  const employee = data.employee
  const attendance = data.attendance

  return (
    <div className="payslip-print-page">
      <div className="no-print-bar">
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>
          <i className="fa-solid fa-print" /> Print / Save PDF
        </button>
        <button type="button" className="btn btn-outline" onClick={() => window.close()}>
          <i className="fa-solid fa-arrow-left" /> Close
        </button>
      </div>

      <div className="ps-card">
        <div className="ps-header">
          <div>
            {logoUrl ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="ps-logo-box">
                  <img src={logoUrl} alt={data.company.name} />
                </div>
                <div className="ps-company">{data.company.name}</div>
              </div>
            ) : (
              <div className="ps-company">{data.company.name}</div>
            )}
            <div className="ps-company-detail">
              {data.company.address && <>{data.company.address}<br /></>}
              {[data.company.phone, data.company.email].filter(Boolean).join(' • ')}
            </div>
          </div>
          <div className="ps-title-block">
            <div className="ps-slip-title">Salary Slip</div>
            <div className="ps-slip-period">{data.periodLabel}</div>
            <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>
              Generated: {formatDate(new Date())}
            </div>
          </div>
        </div>

        <div className="ps-body">
          <div className="ps-meta">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <div className="ps-meta-block"><label>Employee Name</label><span>{employee.name}</span></div>
              <div className="ps-meta-block"><label>Employee ID</label><span>{employee.employeeCode || '—'}</span></div>
              <div className="ps-meta-block"><label>Designation</label><span>{employee.designation || '—'}</span></div>
              <div className="ps-meta-block"><label>Department</label><span>{employee.departmentName || '—'}</span></div>
              <div className="ps-meta-block"><label>Date of Joining</label><span>{employee.dateOfJoining ? formatDate(employee.dateOfJoining) : '—'}</span></div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <div className="ps-meta-block"><label>CNIC</label><span>{employee.cnic || '—'}</span></div>
              <div className="ps-meta-block"><label>Payment Status</label><span style={{ textTransform: 'capitalize' }}>{data.status}</span></div>
              {(employee.bankName || employee.bankAccountNo) && (
                <>
                  <div className="ps-meta-block"><label>Bank</label><span>{employee.bankName || '—'}</span></div>
                  <div className="ps-meta-block"><label>Account No</label><span style={{ fontFamily: 'var(--mono)', fontSize: 12 }}>{employee.bankAccountNo || '—'}</span></div>
                </>
              )}
              {employee.bankIban && (
                <div className="ps-meta-block"><label>IBAN</label><span style={{ fontFamily: 'var(--mono)', fontSize: 11 }}>{employee.bankIban}</span></div>
              )}
            </div>
          </div>

          <div className="ps-attend">
            <div className="ps-attend-cell">
              <div className="val">{attendance.presentDays}</div>
              <div className="lbl">Present</div>
            </div>
            <div className="ps-attend-cell">
              <div className="val">{attendance.absentDays}</div>
              <div className="lbl">Absent</div>
            </div>
            <div className="ps-attend-cell">
              <div className="val">{attendance.leaveDays}</div>
              <div className="lbl">On Leave</div>
            </div>
          </div>

          <div className="ps-section">
            <div>
              <div className="ps-col-title" style={{ color: 'var(--success)', borderColor: 'var(--success)' }}>
                <i className="fa-solid fa-plus-circle" /> Earnings
              </div>
              <PayslipRow label="Basic Salary" value={amounts.basicSalary} />
              <PayslipRow label="House Rent Allowance" value={amounts.houseRentAllowance} />
              <PayslipRow label="Medical Allowance" value={amounts.medicalAllowance} />
              <PayslipRow label="Transport Allowance" value={amounts.transportAllowance} />
              <PayslipRow label="Other Allowance" value={amounts.otherAllowance} />
              <PayslipRow label="Overtime Pay" value={amounts.overtimeAmount} />
              <div className="ps-row subtotal">
                <span className="label">Gross Salary</span>
                <span className="amount" style={{ color: 'var(--success)' }}>{formatMoney(amounts.grossSalary)}</span>
              </div>
            </div>

            <div>
              <div className="ps-col-title" style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }}>
                <i className="fa-solid fa-minus-circle" /> Deductions
              </div>
              <PayslipRow label="Absent Deduction" value={amounts.deductionAbsent} deduct />
              <PayslipRow label="Tardy Deduction" value={amounts.deductionTardy} deduct sub={amounts.tardyCount > 0 ? `${amounts.tardyCount} occurrence(s) this month` : null} />
              <PayslipRow label="Leave Early Deduction" value={amounts.deductionLeaveEarly} deduct sub={amounts.leaveEarlyCount > 0 ? `${amounts.leaveEarlyCount} occurrence(s) this month` : null} />
              <PayslipRow label="Income Tax (FBR)" value={amounts.incomeTax} deduct />
              <PayslipRow label={`Provident Fund (${data.pfRate.toFixed(1)}%)`} value={amounts.providentFund} deduct />
              <PayslipRow label="Other Deduction" value={amounts.deductionOther} deduct />
              <div className="ps-row subtotal">
                <span className="label">Total Deductions</span>
                <span className="deduct">− {formatMoney(data.totalDeductions)}</span>
              </div>
            </div>
          </div>

          {amounts.incentiveAmount > 0 && (
            <div style={{ margin: '0 0 16px', padding: '12px 20px', background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 'var(--radius)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 600, color: '#15803d', fontSize: 13 }}>
                    <i className="fa-solid fa-gift" /> Incentive / Bonus
                  </div>
                  {amounts.incentiveNote && (
                    <div style={{ fontSize: 11.5, color: '#166534', marginTop: 2 }}>{amounts.incentiveNote}</div>
                  )}
                </div>
                <div style={{ fontWeight: 700, fontSize: 16, color: '#15803d' }}>+ {formatMoney(amounts.incentiveAmount)}</div>
              </div>
            </div>
          )}

          <div style={{ background: 'var(--gray-50)', borderRadius: 'var(--radius)', padding: '10px 20px', marginBottom: 16, fontSize: 12.5, color: 'var(--gray-500)', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span>{formatMoney(amounts.grossSalary)} gross</span>
            <span>− {formatMoney(data.totalDeductions)} deductions</span>
            {amounts.incentiveAmount > 0 && (
              <span style={{ color: 'var(--success)' }}>+ {formatMoney(amounts.incentiveAmount)} incentive</span>
            )}
            <span style={{ marginLeft: 'auto', fontWeight: 600, color: 'var(--gray-700)' }}>= {formatMoney(amounts.netSalary)}</span>
          </div>

          <div className="ps-net">
            <div>
              <div className="ps-net-label">Net Take-Home Salary</div>
              <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>{data.periodLabel}</div>
            </div>
            <div className="ps-net-amount">{formatMoney(amounts.netSalary)}</div>
          </div>

          <div className="ps-footer">
            <div><div style={{ height: 40 }} /><div className="ps-sign">Employee Signature</div></div>
            <div><div style={{ height: 40 }} /><div className="ps-sign">HR Manager</div></div>
            <div><div style={{ height: 40 }} /><div className="ps-sign">Authorized Signatory</div></div>
          </div>

          <div className="ps-note">
            This is a computer-generated payslip. No signature required if digitally authenticated.
            {' • '}
            {data.company.name} — Confidential
          </div>
        </div>
      </div>
    </div>
  )
}
