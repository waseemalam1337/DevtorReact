import { useCallback, useEffect, useState } from 'react'
import EmployeeAddModal from '../components/EmployeeAddModal'
import EmployeeEditModal from '../components/EmployeeEditModal'
import EmployeeTerminateModal from '../components/EmployeeTerminateModal'
import RoleBadge from '../components/RoleBadge'
import Toast from '../components/Toast'
import { fetchEmployees, reinstateEmployee, toggleEmployeeStatus } from '../services/employeesApi'
import { formatDate } from '../utils/formatters'
import { getInitials, hasRole } from '../utils/roles'
import { canAccess, canViewPage } from '../utils/permissions'
import '../styles/attendance-calendar.css'
import '../styles/dashboard.css'
import '../styles/employees.css'

const PAGE_SIZE = 10

function StatusBadge({ status }) {
  const cls = status === 'active'
    ? 'badge-green'
    : status === 'terminated'
      ? 'badge-red'
      : 'badge-gray'
  const label = status ? status.charAt(0).toUpperCase() + status.slice(1) : '—'
  return <span className={`badge ${cls}`}>{label}</span>
}

function Pagination({ page, pageSize, totalCount, totalPages, onPageChange }) {
  if (totalCount === 0) return null

  const start = (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, totalCount)

  const pages = []
  const maxVisible = 5
  let startPage = Math.max(1, page - Math.floor(maxVisible / 2))
  let endPage = Math.min(totalPages, startPage + maxVisible - 1)
  if (endPage - startPage + 1 < maxVisible) {
    startPage = Math.max(1, endPage - maxVisible + 1)
  }
  for (let i = startPage; i <= endPage; i += 1) pages.push(i)

  return (
    <div className="employees-pagination">
      <div className="employees-pagination-info">
        Showing {start}–{end} of {totalCount} employees
      </div>
      <div className="employees-pagination-controls">
        <button
          type="button"
          className="btn btn-outline btn-sm employees-page-btn"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <i className="fa-solid fa-chevron-left" aria-hidden="true" />
          Prev
        </button>
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            className={`btn btn-outline btn-sm employees-page-btn${p === page ? ' active' : ''}`}
            onClick={() => onPageChange(p)}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          className="btn btn-outline btn-sm employees-page-btn"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <i className="fa-solid fa-chevron-right" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

export default function EmployeesPage({ user, onNavigate }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [editEmployeeId, setEditEmployeeId] = useState(null)
  const [toast, setToast] = useState(null)
  const [togglingId, setTogglingId] = useState(null)
  const [reinstatingId, setReinstatingId] = useState(null)
  const [terminateEmployee, setTerminateEmployee] = useState(null)

  const isSuperAdmin = hasRole(user.role, 'superadmin')
  const canCreate = canAccess(user, 'employees', 'create')
  const canEdit = canAccess(user, 'employees', 'edit')
  const canDelete = canAccess(user, 'employees', 'delete')
  const canManage = canCreate || canEdit || canDelete
  const canViewSalaryHistory = canAccess(user, 'salary_history', 'view') || canAccess(user, 'employees', 'view')

  const loadEmployees = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetchEmployees({
        search: search || undefined,
        departmentId: departmentId ? Number(departmentId) : undefined,
        page,
        pageSize: PAGE_SIZE,
      })
      setData(response)
      if (response.page !== page) setPage(response.page)
    } catch (err) {
      setError(err.message ?? 'Failed to load employees.')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [search, departmentId, page])

  useEffect(() => {
    loadEmployees()
  }, [loadEmployees])

  function handleFilterSubmit(event) {
    event.preventDefault()
    setPage(1)
    setSearch(searchInput.trim())
  }

  function handleReset() {
    setSearchInput('')
    setSearch('')
    setDepartmentId('')
    setPage(1)
  }

  function handlePageChange(nextPage) {
    setPage(nextPage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleEmployeeCreated(message) {
    setShowAddModal(false)
    setPage(1)
    loadEmployees()
    setToast({
      message: message || 'Employee added successfully.',
      type: 'success',
    })
  }

  function handleEmployeeSaved(message) {
    setEditEmployeeId(null)
    loadEmployees()
    setToast({
      message: message || 'Employee updated successfully.',
      type: 'success',
    })
  }

  function handleTerminated(message) {
    loadEmployees()
    setToast({
      message: message || 'Employee terminated successfully.',
      type: 'success',
    })
  }

  async function handleReinstate(emp) {
    if (!window.confirm('Reinstate this employee?')) return

    setReinstatingId(emp.id)
    try {
      const result = await reinstateEmployee(emp.id)
      await loadEmployees()
      setToast({
        message: result.message || 'Employee reinstated.',
        type: 'success',
      })
    } catch (err) {
      setToast({
        message: err.message ?? 'Failed to reinstate employee.',
        type: 'error',
      })
    } finally {
      setReinstatingId(null)
    }
  }

  async function handleToggleStatus(emp) {
    if (!window.confirm('Toggle employee status?')) return

    setTogglingId(emp.id)
    try {
      const result = await toggleEmployeeStatus(emp.id)
      await loadEmployees()
      setToast({
        message: result.message || 'Employee status updated.',
        type: 'success',
      })
    } catch (err) {
      setToast({
        message: err.message ?? 'Failed to update employee status.',
        type: 'error',
      })
    } finally {
      setTogglingId(null)
    }
  }

  const totalCount = data?.totalCount ?? 0

  return (
    <>
      <div className="employees-header">
        <div style={{ minWidth: 0, flex: 1 }}>
          <h2>{totalCount} Employees</h2>
          <p className="text-muted text-sm" style={{ marginTop: 4 }}>
            Manage all employee records and salary info
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            className="btn btn-primary"
            style={{ flexShrink: 0 }}
            onClick={() => setShowAddModal(true)}
          >
            <i className="fa-solid fa-plus" aria-hidden="true" />
            Add Employee
          </button>
        )}
      </div>

      <div className="card mb-2">
        <form className="employees-filter-form" onSubmit={handleFilterSubmit}>
          <div className="filter-search">
            <label className="form-label" htmlFor="emp-search">Search</label>
            <input
              id="emp-search"
              type="text"
              className="form-control"
              placeholder="Name, email, designation…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <div>
            <label className="form-label" htmlFor="emp-dept">Department</label>
            <select
              id="emp-dept"
              className="form-select"
              value={departmentId}
              onChange={(e) => {
                setDepartmentId(e.target.value)
                setPage(1)
              }}
            >
              <option value="">All Departments</option>
              {(data?.departments ?? []).map((dept) => (
                <option key={dept.id} value={dept.id}>{dept.name}</option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="btn btn-primary">Filter</button>
            <button type="button" className="btn btn-outline" onClick={handleReset}>Reset</button>
          </div>
        </form>
      </div>

      <div className="card">
        {loading && (
          <div className="employees-loading">
            <i className="fa-solid fa-spinner fa-spin" style={{ marginRight: 8 }} />
            Loading employees…
          </div>
        )}

        {!loading && error && (
          <div className="employees-error">
            <p>{error}</p>
            <button type="button" className="btn btn-outline btn-sm" onClick={loadEmployees}>
              Retry
            </button>
          </div>
        )}

        {!loading && !error && (
          <>
            <div className="emp-table-wrap">
              <table className="table emp-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>ID</th>
                    {isSuperAdmin && <th>Company</th>}
                    <th>Department</th>
                    <th>Reports To</th>
                    <th>Role</th>
                    <th>Joined</th>
                    <th>Status</th>
                    <th>Term. Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.items ?? []).length === 0 ? (
                    <tr>
                      <td colSpan={isSuperAdmin ? 10 : 9} className="empty-state">
                        No employees found.
                      </td>
                    </tr>
                  ) : (
                    (data?.items ?? []).map((emp) => (
                      <tr key={emp.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div className="avatar-sm" style={{ flexShrink: 0 }}>
                              {getInitials(emp.name)}
                            </div>
                            <div>
                              <strong>{emp.name}</strong>
                              <br />
                              <span className="text-muted text-sm">{emp.email}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          {emp.employeeId ? (
                            <span className="emp-id">{emp.employeeId}</span>
                          ) : (
                            <span className="text-muted text-sm">—</span>
                          )}
                        </td>
                        {isSuperAdmin && (
                          <td style={{ fontSize: 13 }}>{emp.companyName ?? '—'}</td>
                        )}
                        <td>{emp.departmentName ?? '—'}</td>
                        <td>{emp.reportsToName ?? '—'}</td>
                        <td><RoleBadge role={emp.role} /></td>
                        <td>{formatDate(emp.dateOfJoining)}</td>
                        <td><StatusBadge status={emp.status} /></td>
                        <td>
                          {emp.status === 'terminated' && emp.terminationDate ? (
                            <>
                              <div className="emp-term-date">{formatDate(emp.terminationDate)}</div>
                              {emp.terminationReason && (
                                <div className="emp-term-reason">{emp.terminationReason}</div>
                              )}
                            </>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                        <td>
                          <div className="emp-actions">
                            {canManage ? (
                              <>
                                {emp.id === user.userId && !hasRole(user.role, 'superadmin', 'companyadmin') ? (
                                  <button
                                    type="button"
                                    className="btn btn-outline btn-xs"
                                    title="Cannot edit own record"
                                    onClick={() => window.alert(
                                      'You cannot edit your own record. Please contact your administrator for any updates.',
                                    )}
                                  >
                                    <i className="fa-solid fa-pen" aria-hidden="true" />
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    className="btn btn-outline btn-xs"
                                    title="Edit"
                                    onClick={() => setEditEmployeeId(emp.id)}
                                  >
                                    <i className="fa-solid fa-pen" aria-hidden="true" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="btn btn-outline btn-xs"
                                  title="Salary History"
                                  onClick={() => onNavigate?.('employee_salary_history', { employeeId: emp.id })}
                                >
                                  <i className="fa-solid fa-chart-line" aria-hidden="true" />
                                </button>
                                {emp.status !== 'terminated' && (
                                  <button
                                    type="button"
                                    className={`btn btn-xs ${emp.status === 'active' ? 'btn-warning' : 'btn-success'}`}
                                    disabled={togglingId === emp.id}
                                    onClick={() => handleToggleStatus(emp)}
                                  >
                                    {togglingId === emp.id
                                      ? 'Saving…'
                                      : emp.status === 'active'
                                        ? 'Deactivate'
                                        : 'Activate'}
                                  </button>
                                )}
                                {emp.status === 'active' && (
                                  <button
                                    type="button"
                                    className="btn btn-xs btn-danger"
                                    title="Terminate Employee"
                                    onClick={() => setTerminateEmployee({
                                      id: emp.id,
                                      name: emp.name,
                                      designation: emp.designation,
                                    })}
                                  >
                                    <i className="fa-solid fa-user-slash" aria-hidden="true" />
                                  </button>
                                )}
                                {emp.status === 'terminated' && (
                                  <>
                                    <button
                                      type="button"
                                      className="btn btn-xs btn-outline"
                                      title="View Termination Details"
                                      onClick={() => window.alert(
                                        `Termination: ${formatDate(emp.terminationDate)}\nReason: ${emp.terminationReason ?? '—'}`,
                                      )}
                                    >
                                      <i className="fa-solid fa-eye" aria-hidden="true" />
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-xs btn-success"
                                      title="Reinstate"
                                      disabled={reinstatingId === emp.id}
                                      onClick={() => handleReinstate(emp)}
                                    >
                                      <i className="fa-solid fa-user-check" aria-hidden="true" />
                                      {' '}
                                      {reinstatingId === emp.id ? 'Saving…' : 'Reinstate'}
                                    </button>
                                  </>
                                )}
                              </>
                            ) : canViewSalaryHistory ? (
                              <button
                                type="button"
                                className="btn btn-outline btn-xs"
                                title="Salary History"
                                onClick={() => onNavigate?.('employee_salary_history', { employeeId: emp.id })}
                              >
                                <i className="fa-solid fa-chart-line" aria-hidden="true" />
                              </button>
                            ) : (
                              <span className="text-muted text-sm">View only</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <Pagination
              page={data?.page ?? 1}
              pageSize={data?.pageSize ?? PAGE_SIZE}
              totalCount={data?.totalCount ?? 0}
              totalPages={data?.totalPages ?? 0}
              onPageChange={handlePageChange}
            />
          </>
        )}
      </div>

      <EmployeeAddModal
        open={showAddModal}
        user={user}
        onClose={() => setShowAddModal(false)}
        onCreated={handleEmployeeCreated}
      />

      <EmployeeEditModal
        open={Boolean(editEmployeeId)}
        employeeId={editEmployeeId}
        user={user}
        onClose={() => setEditEmployeeId(null)}
        onSaved={handleEmployeeSaved}
      />

      <EmployeeTerminateModal
        open={Boolean(terminateEmployee)}
        employee={terminateEmployee}
        onClose={() => setTerminateEmployee(null)}
        onTerminated={handleTerminated}
      />

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          duration={1000}
          onClose={() => setToast(null)}
        />
      )}
    </>
  )
}
