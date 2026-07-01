import { useCallback, useEffect, useMemo, useState } from 'react'
import Toast from '../components/Toast'
import { fetchTaxCertificatePage } from '../services/taxCertificateApi'
import { formatMoney } from '../utils/formatters'
import { canAccess } from '../utils/permissions'
import '../styles/tax-certificate-page.css'
import '../styles/company-settings-page.css'

function getYearFromQuery() {
  const year = Number(new URLSearchParams(window.location.search).get('year'))
  const current = new Date().getFullYear()
  return year >= 2000 && year <= 2100 ? year : current
}

function syncYearQuery(year) {
  const url = new URL(window.location.href)
  url.searchParams.set('year', String(year))
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}`)
}

function StatusPill({ status }) {
  const paid = status === 'paid'
  return (
    <span
      style={{
        fontSize: 11,
        padding: '2px 8px',
        borderRadius: 10,
        background: paid ? '#dcfce7' : '#fef9c3',
        color: paid ? '#15803d' : '#a16207',
        fontWeight: 600,
      }}
    >
      {status ? status.charAt(0).toUpperCase() + status.slice(1) : '—'}
    </span>
  )
}

function CertificateView({ certificate }) {
  const { employer, employee, summary, payrollRows, fbrRows } = certificate
  const fbrTotal = fbrRows.reduce((sum, row) => sum + row.employeeTax, 0)

  return (
    <div className="cert-wrap">
      <div className="cert-top">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', opacity: 0.65, marginBottom: 6 }}>
              Pakistan · Federal Board of Revenue
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, marginBottom: 3 }}>Income Tax Deduction Certificate</div>
            <div style={{ fontSize: 13, opacity: 0.75 }}>Under Section 149, Income Tax Ordinance 2001</div>
          </div>
          <div style={{ textAlign: 'right', fontSize: 12, opacity: 0.8 }}>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>{certificate.certificateNo}</div>
            <div>Tax Year: {certificate.fiscalYearLabel}</div>
            <div>Issue Date: {certificate.issueDate}</div>
          </div>
        </div>
      </div>

      <div className="cert-section" style={{ background: '#f8fafc' }}>
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#64748b', marginBottom: 12 }}>
          Employer (Withholding Agent)
        </div>
        <div className="info-grid">
          <div><div className="cert-label">Company Name</div><div className="cert-value">{employer.companyName || '—'}</div></div>
          <div><div className="cert-label">Address</div><div className="cert-value">{employer.address || '—'}</div></div>
          <div><div className="cert-label">NTN</div><div className="cert-value">{employer.ntn || '—'}</div></div>
        </div>
      </div>

      <div className="cert-section">
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#64748b', marginBottom: 12 }}>
          Employee Details
        </div>
        <div className="info-grid">
          <div><div className="cert-label">Full Name</div><div className="cert-value">{employee.name}</div></div>
          <div><div className="cert-label">Employee ID</div><div className="cert-value">{employee.employeeCode || '—'}</div></div>
          <div><div className="cert-label">Designation</div><div className="cert-value">{employee.designation || '—'}</div></div>
          <div><div className="cert-label">Department</div><div className="cert-value">{employee.department || '—'}</div></div>
          <div><div className="cert-label">CNIC / NTN</div><div className="cert-value">{employee.cnic || '—'}</div></div>
          <div><div className="cert-label">Tax Period</div><div className="cert-value">{certificate.taxPeriodLabel}</div></div>
        </div>
      </div>

      <div className="cert-section">
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#64748b', marginBottom: 12 }}>
          Annual Tax Summary
        </div>
        <div className="summary-grid">
          {[
            ['Annual Gross Salary', summary.annualGross, '#1e40af'],
            ['Total Tax Deducted', summary.annualTax, '#b45309'],
            ['Provident Fund', summary.annualPf, '#065f46'],
            ['Total Net Paid', summary.annualNet, '#15803d'],
          ].map(([label, value, color]) => (
            <div key={label} className="summary-box">
              <div className="cert-label" style={{ marginBottom: 4 }}>{label}</div>
              <div style={{ fontSize: 15, fontWeight: 700, color, fontFamily: 'var(--mono)' }}>{formatMoney(value)}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="cert-section">
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#64748b', marginBottom: 12 }}>
          Monthly Tax Deduction Detail
        </div>
        <table className="cert-table">
          <thead>
            <tr>
              <th>Month</th>
              <th style={{ textAlign: 'right' }}>Gross Salary</th>
              <th style={{ textAlign: 'right' }}>Incentive / Bonus</th>
              <th style={{ textAlign: 'right' }}>Taxable Income</th>
              <th style={{ textAlign: 'right' }}>Tax Deducted</th>
              <th style={{ textAlign: 'right' }}>PF Deducted</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {payrollRows.map((row) => (
              <tr key={`${row.year}-${row.month}`}>
                <td>{row.monthLabel}</td>
                <td style={{ textAlign: 'right', fontFamily: 'var(--mono)' }}>{formatMoney(row.grossSalary)}</td>
                <td style={{ textAlign: 'right', fontFamily: 'var(--mono)', color: row.incentiveAmount > 0 ? '#15803d' : '#94a3b8' }}>
                  {row.incentiveAmount > 0 ? `+${formatMoney(row.incentiveAmount)}` : '—'}
                  {row.incentiveAmount > 0 && row.incentiveNote && (
                    <div style={{ fontSize: 10, color: '#64748b' }}>{row.incentiveNote}</div>
                  )}
                </td>
                <td style={{ textAlign: 'right', fontFamily: 'var(--mono)' }}>{formatMoney(row.taxableIncome)}</td>
                <td style={{ textAlign: 'right', fontFamily: 'var(--mono)', fontWeight: 600, color: '#b45309' }}>{formatMoney(row.incomeTax)}</td>
                <td style={{ textAlign: 'right', fontFamily: 'var(--mono)' }}>{formatMoney(row.providentFund)}</td>
                <td><StatusPill status={row.status} /></td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="cert-total">
              <td colSpan={2}><strong>FY {certificate.fiscalYearLabel} Total ({summary.monthCount} months)</strong></td>
              <td style={{ textAlign: 'right', fontFamily: 'var(--mono)', color: '#15803d' }}>{formatMoney(summary.totalIncentive)}</td>
              <td style={{ textAlign: 'right', fontFamily: 'var(--mono)' }}>{formatMoney(summary.annualGross)}</td>
              <td style={{ textAlign: 'right', fontFamily: 'var(--mono)' }}>{formatMoney(summary.annualTax)}</td>
              <td style={{ textAlign: 'right', fontFamily: 'var(--mono)' }}>{formatMoney(summary.annualPf)}</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>

      {fbrRows.length > 0 && (
        <div className="cert-section">
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#64748b', marginBottom: 12 }}>
            FBR Tax Payments — PSID / CPR Records
          </div>
          <table className="cert-table">
            <thead>
              <tr>
                <th>Period</th>
                <th>Payment Date</th>
                <th>PSID / CPR No.</th>
                <th>Bank Name</th>
                <th style={{ textAlign: 'right' }}>Tax Deducted from Salary</th>
                <th>Status</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {fbrRows.map((row, idx) => (
                <tr key={`${row.periodYear}-${row.periodMonth}-${idx}`}>
                  <td>{row.periodLabel}</td>
                  <td>{row.paymentDate}</td>
                  <td style={{ fontFamily: 'var(--mono)', fontWeight: 600 }}>{row.paymentRef || '—'}</td>
                  <td>{row.bankName || '—'}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'var(--mono)', fontWeight: 700, color: '#b45309' }}>{formatMoney(row.employeeTax)}</td>
                  <td><StatusPill status={row.status} /></td>
                  <td style={{ fontSize: 12, color: '#64748b' }}>{row.notes || '—'}</td>
                </tr>
              ))}
              <tr className="cert-total">
                <td colSpan={4}><strong>Total Tax Deducted & Paid</strong></td>
                <td style={{ textAlign: 'right', fontFamily: 'var(--mono)' }}>{formatMoney(fbrTotal)}</td>
                <td colSpan={2} />
              </tr>
            </tbody>
          </table>
        </div>
      )}

      <div className="cert-section">
        <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 8, padding: '14px 16px', fontSize: 12.5, color: '#0c4a6e', marginBottom: 20, lineHeight: 1.7 }}>
          <strong>Declaration:</strong> This is to certify that the above-mentioned employee has been employed with {employer.companyName || 'the company'} during the tax year {certificate.fiscalYearLabel}.
          {' '}The income tax amounting to <strong>{formatMoney(summary.annualTax)}</strong> has been deducted at source under Section 149 of the Income Tax Ordinance, 2001 and deposited with the Federal Board of Revenue.
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 24, marginTop: 8 }}>
          <div><div className="stamp-box"><span>Company Stamp</span></div></div>
          <div>
            <div style={{ marginTop: 50, borderTop: '1px solid #334155', paddingTop: 6, textAlign: 'center' }}>
              <div style={{ fontSize: 12, color: '#64748b' }}>Authorized Signatory</div>
              <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>Name & Designation</div>
            </div>
          </div>
          <div>
            <div style={{ marginTop: 50, borderTop: '1px solid #334155', paddingTop: 6, textAlign: 'center' }}>
              <div style={{ fontSize: 12, color: '#64748b' }}>HR / Finance Manager</div>
              <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>Date: {certificate.issueDate}</div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ padding: '12px 36px', background: '#f8fafc', fontSize: 11, color: '#94a3b8', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <span>Devtor360 — {employer.companyName}</span>
        <span>Certificate No: {certificate.certificateNo} · Tax Year {certificate.fiscalYearLabel}</span>
        <span>Generated: {certificate.generatedAt}</span>
      </div>
    </div>
  )
}

export default function TaxCertificatePage({ user, myMode: myModeProp = false }) {
  const isAdminView = canAccess(user, 'tax_certificate', 'view')
    && (canAccess(user, 'employees', 'view') || canAccess(user, 'payroll', 'view'))
  const requestMyMode = myModeProp || !isAdminView
  const initialYear = useMemo(() => getYearFromQuery(), [])
  const [filterYear, setFilterYear] = useState(initialYear)
  const [employeeId, setEmployeeId] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)

  const load = useCallback(async (year, empId, my) => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchTaxCertificatePage({
        year,
        employeeId: empId || undefined,
        my,
      })
      setData(result)
      setFilterYear(result.filterYear)
      if (my) syncYearQuery(result.filterYear)
    } catch (err) {
      setError(err.message || 'Failed to load tax certificate.')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load(initialYear, undefined, requestMyMode)
  }, [load, initialYear, requestMyMode])

  function handleView(e) {
    e.preventDefault()
    load(filterYear, employeeId || undefined, requestMyMode)
  }

  function handleYearChange(year) {
    setFilterYear(year)
    if (requestMyMode || data?.myMode) {
      load(year, employeeId || undefined, true)
    }
  }

  const certificate = data?.certificate
  const yearOptions = data?.yearOptions?.length
    ? data.yearOptions
    : Array.from({ length: 6 }, (_, i) => {
        const y = new Date().getFullYear() - i
        return { year: y, label: String(y) }
      })

  const selectedYearLabel = yearOptions.find((opt) => opt.year === filterYear)?.label ?? String(filterYear)

  if (loading && !data) {
    return <div className="card" style={{ padding: 24 }}>Loading tax certificate...</div>
  }

  if (error && !data) {
    return <div className="card" style={{ padding: 24 }}><p>{error}</p></div>
  }

  const myMode = data?.myMode ?? requestMyMode
  const showEmptySelect = !myMode && !employeeId
  const showNoPayroll = (myMode || employeeId) && !certificate && !loading

  return (
    <div className="tax-certificate-page company-settings-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="section-header mb-3 no-print">
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 600 }}>
            <i className="fa-solid fa-certificate" style={{ color: 'var(--primary)', marginRight: 8 }} />
            Income Tax Certificate
          </h2>
          <p className="text-muted text-sm mt-1">Official tax deduction certificate for FBR submission</p>
        </div>
        {certificate && (
          <button type="button" className="btn btn-primary no-print" onClick={() => window.print()}>
            <i className="fa-solid fa-print" /> Print / Save PDF
          </button>
        )}
      </div>

      <div className="card mb-3 no-print" style={{ padding: '14px 18px' }}>
        <form onSubmit={handleView} style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          {myMode ? (
            <div style={{ width: 260, padding: '8px 12px', background: 'var(--gray-50)', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius)', color: 'var(--gray-700)', fontSize: 13.5 }}>
              <i className="fa-solid fa-user" style={{ color: 'var(--gray-400)', marginRight: 6 }} />
              {user?.name || 'My certificate'}
            </div>
          ) : (
            <select
              className="form-select"
              style={{ width: 260 }}
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
            >
              <option value="">-- Select Employee --</option>
              {(data?.employees ?? []).map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({emp.employeeCode || emp.id})
                </option>
              ))}
            </select>
          )}
          <select
            className="form-select"
            style={{ width: 130 }}
            value={filterYear}
            onChange={(e) => handleYearChange(Number(e.target.value))}
          >
            {yearOptions.map((opt) => (
              <option key={opt.year} value={opt.year}>FY {opt.label}</option>
            ))}
          </select>
          {!myMode ? (
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <i className="fa-solid fa-eye" /> View
            </button>
          ) : (
            <button type="submit" className="btn btn-outline btn-sm" disabled={loading}>
              <i className="fa-solid fa-rotate" /> Refresh
            </button>
          )}
        </form>
      </div>

      {showEmptySelect && (
        <div className="card" style={{ padding: 48, textAlign: 'center', color: 'var(--gray-400)' }}>
          <i className="fa-solid fa-certificate" style={{ fontSize: 52, display: 'block', marginBottom: 14, opacity: 0.25 }} />
          Select an employee to view their tax certificate.
        </div>
      )}

      {showNoPayroll && !showEmptySelect && (
        <div className="card" style={{ padding: 48, textAlign: 'center', color: 'var(--gray-400)' }}>
          <i className="fa-solid fa-receipt" style={{ fontSize: 52, display: 'block', marginBottom: 14, opacity: 0.25 }} />
          {myMode ? (
            <>
              No payroll records found for <strong>{user?.name}</strong> in FY {selectedYearLabel}.
              {!isEmployee && (
                <div style={{ marginTop: 10, fontSize: 13, color: 'var(--primary)' }}>
                  Tax certificate is generated from payroll records. Please ensure payroll has been processed for this year.
                </div>
              )}
            </>
          ) : (
            <>No payroll records found for the selected employee in FY {selectedYearLabel}.</>
          )}
        </div>
      )}

      {certificate && <CertificateView certificate={certificate} />}
    </div>
  )
}
