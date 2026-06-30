import { useCallback, useEffect, useMemo, useState } from 'react'
import { fetchMyPayslip, openPayslipPrint } from '../services/myPayslipApi'
import { formatMoney } from '../utils/formatters'
import '../styles/time-requests-admin-page.css'
import '../styles/dashboard.css'
import '../styles/company-settings-page.css'

const STATUS_BADGE = {
  draft: 'badge-gray',
  generated: 'badge-amber',
  paid: 'badge-green',
}

const MONTHS = Array.from({ length: 12 }, (_, i) => ({
  value: i + 1,
  label: new Date(2000, i, 1).toLocaleDateString('en-GB', { month: 'long' }),
}))

function getYearOptions() {
  const current = new Date().getFullYear()
  return Array.from({ length: 6 }, (_, i) => current - i)
}

function getPeriodFromQuery() {
  const params = new URLSearchParams(window.location.search)
  const month = Number(params.get('month'))
  const year = Number(params.get('year'))
  const now = new Date()
  return {
    month: month >= 1 && month <= 12 ? month : now.getMonth() + 1,
    year: year >= 2000 ? year : now.getFullYear(),
  }
}

function syncPeriodQuery(month, year) {
  const url = new URL(window.location.href)
  url.searchParams.set('month', String(month))
  url.searchParams.set('year', String(year))
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}`)
}

function StatCard({ icon, iconClass, label, value, valueStyle }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${iconClass}`}>
        <i className={`fa-solid ${icon}`} aria-hidden="true" />
      </div>
      <div className="stat-label">{label}</div>
      <div className="stat-value" style={valueStyle}>{value}</div>
    </div>
  )
}

function EarningsRow({ label, value }) {
  if (!value || value <= 0) return null
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13.5, borderBottom: '1px solid var(--gray-50)' }}>
      <span style={{ color: 'var(--gray-600)' }}>{label}</span>
      <span style={{ fontWeight: 500 }}>{formatMoney(value)}</span>
    </div>
  )
}

function DeductionRow({ label, value, sub }) {
  if (!value || value <= 0) return null
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13.5, borderBottom: '1px solid var(--gray-50)', gap: 12 }}>
      <div>
        <span style={{ color: 'var(--gray-600)' }}>{label}</span>
        {sub && <div style={{ fontSize: 11, color: 'var(--gray-400)' }}>{sub}</div>}
      </div>
      <span style={{ color: 'var(--danger)', whiteSpace: 'nowrap' }}>− {formatMoney(value)}</span>
    </div>
  )
}

export default function MyPayslipPage() {
  const initialPeriod = useMemo(() => getPeriodFromQuery(), [])
  const [month, setMonth] = useState(initialPeriod.month)
  const [year, setYear] = useState(initialPeriod.year)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async (selectedMonth, selectedYear) => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchMyPayslip(selectedMonth, selectedYear)
      setData(result)
    } catch (err) {
      setError(err.message || 'Failed to load payslip.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load(month, year)
  }, [load, month, year])

  function handleView(e) {
    e.preventDefault()
    syncPeriodQuery(month, year)
    load(month, year)
  }

  const current = data?.current
  const history = data?.history ?? []
  const pfRate = data?.pfRate ?? 0
  const periodLabel = data?.periodLabel ?? ''

  return (
    <div className="time-requests-admin-page company-settings-page">
      <div className="section-header mb-3">
        <h2 style={{ fontSize: 18, fontWeight: 600 }}>My Payslip</h2>
        <form onSubmit={handleView} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select className="form-select" style={{ width: 'auto' }} value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {MONTHS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
          <select className="form-select" style={{ width: 'auto' }} value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {getYearOptions().map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <button type="submit" className="btn btn-outline">View</button>
        </form>
      </div>

      {loading && !data && (
        <div className="card" style={{ padding: 24 }}>Loading payslip...</div>
      )}

      {error && !data && (
        <div className="card" style={{ padding: 24 }}><p>{error}</p></div>
      )}

      {data && current && (
        <>
          <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 20 }}>
            <StatCard icon="fa-money-bill-wave" iconClass="green" label="Gross Salary" value={formatMoney(current.grossSalary)} valueStyle={{ fontSize: 20 }} />
            <StatCard icon="fa-hand-holding-dollar" iconClass="blue" label="Net Salary" value={formatMoney(current.netSalary)} valueStyle={{ fontSize: 20, color: 'var(--primary)' }} />
            <StatCard icon="fa-landmark" iconClass="amber" label="Income Tax" value={formatMoney(current.incomeTax)} valueStyle={{ fontSize: 20 }} />
            <StatCard icon="fa-user-check" iconClass="teal" label="Days Present" value={current.presentDays} />
          </div>

          <div className="card mb-2" style={{ padding: 20 }}>
            <div className="card-header" style={{ padding: 0, marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="card-title">Payslip — {periodLabel}</div>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => openPayslipPrint(current.id)}>
                <i className="fa-solid fa-file-pdf" /> View Full Payslip
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--success)', borderBottom: '1px solid var(--gray-200)', paddingBottom: 8, marginBottom: 10 }}>
                  Earnings
                </div>
                <EarningsRow label="Basic Salary" value={current.basicSalary} />
                <EarningsRow label="House Rent" value={current.houseRentAllowance} />
                <EarningsRow label="Medical" value={current.medicalAllowance} />
                <EarningsRow label="Transport" value={current.transportAllowance} />
                <EarningsRow label="Other" value={current.otherAllowance} />
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', fontSize: 14, fontWeight: 600, borderTop: '2px solid var(--gray-200)', marginTop: 4 }}>
                  <span>Gross</span>
                  <span style={{ color: 'var(--success)' }}>{formatMoney(current.grossSalary)}</span>
                </div>
              </div>

              <div>
                <div style={{ fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--danger)', borderBottom: '1px solid var(--gray-200)', paddingBottom: 8, marginBottom: 10 }}>
                  Deductions
                </div>
                <DeductionRow label="Absent Deduction" value={current.deductionAbsent} />
                <DeductionRow label="Tardy Deduction" value={current.deductionTardy} sub={current.tardyCount > 0 ? `${current.tardyCount} occurrence(s) this month` : null} />
                <DeductionRow label="Leave Early Deduction" value={current.deductionLeaveEarly} sub={current.leaveEarlyCount > 0 ? `${current.leaveEarlyCount} occurrence(s) this month` : null} />
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13.5, borderBottom: '1px solid var(--gray-50)' }}>
                  <span style={{ color: 'var(--gray-600)' }}>Income Tax (FBR)</span>
                  <span style={{ color: 'var(--danger)' }}>− {formatMoney(current.incomeTax)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13.5, borderBottom: '1px solid var(--gray-50)' }}>
                  <span style={{ color: 'var(--gray-600)' }}>Provident Fund ({pfRate.toFixed(1)}%)</span>
                  <span style={{ color: 'var(--danger)' }}>− {formatMoney(current.providentFund)}</span>
                </div>
                {current.incentiveAmount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13.5, borderBottom: '1px solid var(--gray-50)', gap: 12 }}>
                    <div>
                      <span style={{ color: '#15803d', fontWeight: 500 }}>Incentive / Bonus</span>
                      {current.incentiveNote && <div style={{ fontSize: 11, color: 'var(--gray-400)' }}>{current.incentiveNote}</div>}
                    </div>
                    <span style={{ color: '#15803d', fontWeight: 600 }}>+ {formatMoney(current.incentiveAmount)}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', fontSize: 14, fontWeight: 600, borderTop: '2px solid var(--gray-200)', marginTop: 4 }}>
                  <span>Net Salary</span>
                  <span style={{ color: 'var(--primary)' }}>{formatMoney(current.netSalary)}</span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {data && !current && !loading && (
        <div className="card" style={{ textAlign: 'center', padding: 48, marginBottom: 20 }}>
          <i className="fa-solid fa-file-invoice-dollar" style={{ fontSize: 48, color: 'var(--gray-300)', display: 'block', marginBottom: 16 }} />
          <div style={{ fontSize: 16, fontWeight: 500, color: 'var(--gray-500)' }}>No payslip for {periodLabel}</div>
          <div className="text-muted text-sm mt-1">Your payslip will appear here once HR generates it.</div>
        </div>
      )}

      {data && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="card-header" style={{ padding: '14px 20px' }}>
            <div className="card-title">Payslip History</div>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Gross</th>
                  <th>Tax</th>
                  <th>Net</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {history.map((row) => (
                  <tr key={row.id}>
                    <td><strong>{row.periodLabel}</strong></td>
                    <td>{formatMoney(row.grossSalary)}</td>
                    <td style={{ color: 'var(--danger)' }}>{formatMoney(row.incomeTax)}</td>
                    <td style={{ color: 'var(--primary)', fontWeight: 600 }}>{formatMoney(row.netSalary)}</td>
                    <td>
                      <span className={`badge ${STATUS_BADGE[row.status] ?? 'badge-gray'}`}>
                        {row.status.charAt(0).toUpperCase() + row.status.slice(1)}
                      </span>
                    </td>
                    <td>
                      <button type="button" className="btn btn-outline btn-xs" onClick={() => openPayslipPrint(row.id)}>
                        <i className="fa-solid fa-file-pdf" /> View
                      </button>
                    </td>
                  </tr>
                ))}
                {history.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: 30, color: 'var(--gray-400)' }}>
                      No payslip history found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
