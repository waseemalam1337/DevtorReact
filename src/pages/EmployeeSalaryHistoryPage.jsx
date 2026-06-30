import { useCallback, useEffect, useState } from 'react'
import { fetchSalaryHistory } from '../services/employeesApi'
import { formatDate, formatMoney } from '../utils/formatters'
import '../styles/dashboard.css'
import '../styles/employees.css'
import '../styles/salary-history.css'

const SALARY_COMPONENTS = [
  { key: 'basicSalary', label: 'Basic' },
  { key: 'houseRentAllowance', label: 'HRA' },
  { key: 'medicalAllowance', label: 'Medical' },
  { key: 'transportAllowance', label: 'Transport' },
  { key: 'otherAllowance', label: 'Other' },
]

export default function EmployeeSalaryHistoryPage({ employeeId, onNavigate }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadHistory = useCallback(async () => {
    if (!employeeId) return
    setLoading(true)
    setError(null)
    try {
      const response = await fetchSalaryHistory(employeeId)
      setData(response)
    } catch (err) {
      setError(err.message ?? 'Failed to load salary history.')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [employeeId])

  useEffect(() => {
    loadHistory()
  }, [loadHistory])

  const employee = data?.employee
  const history = data?.history ?? []
  const subtitle = [employee?.name, employee?.employeeId, employee?.departmentName]
    .filter(Boolean)
    .join(' · ')

  return (
    <>
      <div className="salary-history-header">
        <div>
          <h2>Salary History</h2>
          {subtitle && <p className="text-muted text-sm">{subtitle}</p>}
        </div>
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => onNavigate('employees')}
        >
          <i className="fa-solid fa-arrow-left" aria-hidden="true" />
          Back
        </button>
      </div>

      {loading && (
        <div className="employees-loading">
          <i className="fa-solid fa-spinner fa-spin" style={{ marginRight: 8 }} />
          Loading salary history…
        </div>
      )}

      {!loading && error && (
        <div className="card">
          <div className="employees-error">
            <p>{error}</p>
            <button type="button" className="btn btn-outline btn-sm" onClick={loadHistory}>
              Retry
            </button>
          </div>
        </div>
      )}

      {!loading && !error && employee && (
        <>
          <div className="card salary-current-card mb-3">
            <div className="salary-current-title">Current Salary</div>
            <div className="salary-current-grid">
              {SALARY_COMPONENTS.map(({ key, label }) => (
                <div key={key}>
                  <div className="salary-current-label">{label}</div>
                  <div className="salary-current-value">{formatMoney(employee[key])}</div>
                </div>
              ))}
              <div>
                <div className="salary-current-label">Gross</div>
                <div className="salary-current-gross">{formatMoney(employee.grossSalary)}</div>
              </div>
            </div>
          </div>

          <div className="card salary-history-card">
            <div className="card-header">
              <div className="card-title">
                Change History ({history.length} records)
              </div>
            </div>

            {history.length === 0 ? (
              <div className="salary-history-empty">
                No salary history recorded yet. History is created automatically when salary is changed.
              </div>
            ) : (
              <div className="table-wrap">
                <table className="table salary-history-table">
                  <thead>
                    <tr>
                      <th>Effective From</th>
                      <th>Basic</th>
                      <th>HRA</th>
                      <th>Medical</th>
                      <th>Transport</th>
                      <th>Other</th>
                      <th>Gross</th>
                      <th>Reason</th>
                      <th>Changed By</th>
                      <th>Recorded At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((row) => (
                      <tr key={row.id} className={row.isCurrent ? 'is-current' : ''}>
                        <td>
                          <strong>{formatDate(row.effectiveDate)}</strong>
                          {row.isCurrent && (
                            <span className="badge badge-green" style={{ marginLeft: 6 }}>
                              Current
                            </span>
                          )}
                        </td>
                        <td className="salary-mono">{formatMoney(row.basicSalary)}</td>
                        <td className="salary-mono">{formatMoney(row.houseRentAllowance)}</td>
                        <td className="salary-mono">{formatMoney(row.medicalAllowance)}</td>
                        <td className="salary-mono">{formatMoney(row.transportAllowance)}</td>
                        <td className="salary-mono">{formatMoney(row.otherAllowance)}</td>
                        <td className="salary-mono salary-gross">{formatMoney(row.grossSalary)}</td>
                        <td className="salary-reason">{row.changeReason ?? '—'}</td>
                        <td className="salary-meta">{row.changedByName ?? '—'}</td>
                        <td className="salary-meta">{formatDate(row.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </>
  )
}
